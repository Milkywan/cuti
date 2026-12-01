/**
 * ============================================================================
 * PT BAJA JAYA LESTARI (BJL) — TIMESHEET, LEAVE & LUMPSUM ENGINE (bjl-module.js)
 * ============================================================================
 * Fitur Lengkap BJL v3.3.5 (Revisi S [SKD] Tetap Terhitung di Dalam X + Sinkronisasi Rekap X):
 * - Kode S (Sakit dengan Keterangan Dokter / SKD) tetap terhitung bekerja di dalam X (sakit saat bekerja di site & disahkan dokter site)
 * - Penomoran DL (DL1, DL2, DL3...) berlanjut melewati CP/CT/TRV (hanya reset saat kembali X/OFF normal atau CM reset) dan dihitung bekerja sebagai X
 * - Total X per bulan dan 1 tahun penuh menyertakan hari kerja + S (SKD) + DL + OFF di site
 * - DL di tengah Cuti Periodik (CP) otomatis menggeser sisa CP; Hari Travel (TRV) & fase cuti dapat diubah manual
 * - Perbaikan bug rekap jumlah X saat override 1 siklus blok penuh agar 100% identik dengan input 1 per 1 & sinkron di seluruh tabel/Excel
 * - Grade otomatis mengunci Siklus Roster:
 *     M5 ke atas (P5-P7, M5-M9, X1-X3, Y, Z) -> X56 (pembagi CE 4)
 *     M3 & M4 (S4, P3-P4, M3-M4)             -> X63 (pembagi CE 4,5)
 *     M2 ke bawah (S1-S3, P1-P2, M1-M2)      -> X70 (pembagi CE 5)
 * - Pola Sistem Hari Kerja: 13:1, 6:1, dan 2:1 (2 Hari Kerja : 1 Hari OFF) + Tanggal Acuan Hari OFF Pertama
 * - Extend Kerja On-Site (batas SOP 42 hr, simulasi s/d 90 hr): setelah target roster (X56/X63/X70),
 *   hitungan X mulai ulang X1..X42 dengan blok warna gelap (X43+ merah gelap peringatan SOP) + Total Hari X
 * - Cuti Percepatan (Urgent maks. H-14): target site maju (misal X70 - 14 = X56), CP dipotong tabel resmi pembagi (4 / 4,5 / 5) & aturan SOP (<= 0,5 -> 0; > 0,5 -> 1)
 * - COS (Cuti On Site): istirahat wajib di mess min. 1 hari (bukan X), sisa CP diuangkan, tanpa TRV & Lumpsum,
 *   hari berikutnya langsung masuk X1 periode baru
 * - Tabungan Hak Cuti Ekstra (earnedCE) & Stepper Ambil CE bebas pilih periode selama saldo mencukupi
 * - Hari Travel (TRV):
 *     TRV 0 = 0 hr
 *     TRV 1 = 1 hr berangkat (TRV1 hijau) + 1 hr balik (TRV1 oranye) = 2 hr PP
 *     TRV 2 = 2 hr berangkat (TRV1, TRV2 hijau) + 2 hr balik (TRV1, TRV2 oranye) = 4 hr PP + Tiket Pesawat
 * - Bracket Cuti Tahunan (CT) Otomatis Berdasarkan Masa Kerja (12–15 hr)
 * - Master Uang Lumpsum 26 Kota dari Excel (Berangkat Hijau / Kembali Oranye) + Slot Mandiri P6, P7, M8, M9, Y, Z
 * - Validasi SOP Penetapan & Perubahan POH (BJL-H-SOP-HRGA-005T)
 * - 19 Kode Status Resmi (kode.xlsx): OFF/S/DL (X lanjut), IS/A/I/IK/PH/TT/R (X terhenti tdk reset),
 *   CM (X reset X1), SL/SL+CP (jeda on-site; sekalian cuti H-14 & pasca-CP reset X1),
 *   KL/KS (konversi 50% ÷ pembagi CE tanpa batas 42 hari), serta C/CI/CE/T/TRV manual
 * - Kunci Periode (History Lock), Libur Nasional 2025-2027, Export Excel 5 Sheet
 * - Blok Tanda Tangan PDF Dinamis & Export Excel (.xlsx) 4 Sheet + Print PDF A4 Landscape
 * ============================================================================
 */

(function () {
  'use strict';

  const CFG = window.BJL_CONFIG;
  if (!CFG) return;

  const STORAGE_KEY = 'bjl_timesheet_state_v3';
  const SCENARIOS_KEY = 'bjl_timesheet_scenarios_v3';
  const CUSTOM_LUMPSUM_KEY = 'bjl_custom_lumpsum_v3';
  const SIG_STORAGE_KEY = 'ts_sim_signatures_BJL_v3';
  const MAX_EXTEND_SOP = Number(CFG.maxExtendSopDays) || 42;
  const MAX_EXTEND_INPUT = Number(CFG.maxExtendInputDays) || 90;
  const MAX_EARLY_LEAVE = Number(CFG.maxEarlyLeaveDays) || 14;

  function getRosterForGrade(grade) {
    if (CFG.gradeToRoster && CFG.gradeToRoster[grade]) {
      return CFG.gradeToRoster[grade];
    }
    return CFG.defaults.rosterCode || 'X70';
  }

  // ---------- DEFAULT STATE ----------
  function createDefaultState() {
    const d = CFG.defaults;
    const initBracket = calcCtBracket(parseISODate(d.joinDate), parseISODate(d.startDate));
    const initRoster = getRosterForGrade(d.employeeGrade);
    return {
      employeeName: d.employeeName,
      employeeNik: d.employeeNik,
      employeeDepartment: d.employeeDepartment,
      employeeRole: d.employeeRole,
      employeeGrade: d.employeeGrade,
      rosterCode: initRoster,
      workPattern: d.workPattern,
      firstOffRefDate: d.firstOffRefDate || '',
      extraLeaveRounding: d.extraLeaveRounding, // 'sop_half_down' | 'round' | 'floor' | 'ceil'
      pohCity: d.pohCity,
      joinDate: d.joinDate,
      startDate: d.startDate,
      autoCtFromBracket: true,
      annualLeaveBalance: initBracket.days,
      defaultPeriodicDays: 14,
      viewMode: d.viewMode,
      showHolidays: d.showHolidays !== false,
      cycleExtends: {},      // { [cycle]: extraSiteDays }
      cycleEarlyLeaves: {},  // { [cycle]: earlyDays (0..14) }
      cycleCosEnabled: {},   // { [cycle]: boolean }
      cycleCosDays: {},      // { [cycle]: cosDays (>=1) }
      ceAllocations: {},     // { [cycle]: ceDaysTaken }
      cyclePeriodicDays: {}, // { [cycle]: customCPDays }
      ctAllocations: {},     // { [cycle]: ctDays }
      lockedCycles: {},      // { [cycle]: { extendDays, earlyLeaveDays, cosEnabled, cosDays, ceDays, cpDays, ctDays, rosterCode, workPattern, pohCity } }
      manualOverrides: {},   // { [iso]: { type, note } }
      selectedDateKey: null
    };
  }

  const state = createDefaultState();
  let lastSim = null;

  // ---------- UTILITIES ----------
  function parseISODate(str) {
    if (!str || typeof str !== 'string') return null;
    const p = str.split('-').map(Number);
    if (p.length !== 3 || p.some(isNaN)) return null;
    const d = new Date(p[0], p[1] - 1, p[2]);
    return d.getFullYear() === p[0] && d.getMonth() === p[1] - 1 && d.getDate() === p[2] ? d : null;
  }

  function toISODate(d) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function addDays(d, n) {
    return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  }

  function diffCalendarDays(dateA, dateB) {
    const utcA = Date.UTC(dateA.getFullYear(), dateA.getMonth(), dateA.getDate());
    const utcB = Date.UTC(dateB.getFullYear(), dateB.getMonth(), dateB.getDate());
    return Math.round((utcA - utcB) / 86400000);
  }

  function daysInMonth(year, monthIndex) {
    return new Date(year, monthIndex + 1, 0).getDate();
  }

  function clampInt(val, min, max, fallback) {
    const n = Math.floor(Number(val));
    if (isNaN(n)) return fallback;
    return Math.max(min, Math.min(max, n));
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function formatDateID(d, shortMonth) {
    if (!d) return '-';
    const months = shortMonth ? CFG.labels.monthNamesShort : CFG.labels.monthNamesFull;
    return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
  }

  function formatDateFullID(d) {
    if (!d) return '-';
    return `${CFG.labels.dayNamesFull[d.getDay()]}, ${formatDateID(d, false)}`;
  }

  function formatRp(n) {
    if (n === null || n === undefined || isNaN(Number(n))) return 'Belum Diisi';
    return 'Rp ' + Math.round(Number(n)).toLocaleString('id-ID');
  }

  function getHoliday(iso) {
    return (CFG.holidays && CFG.holidays[iso]) ? CFG.holidays[iso] : null;
  }

  function getRosterSpec(code) {
    return CFG.rosters[code || state.rosterCode] || CFG.rosters.X63;
  }

  function getPatternSpec(pat) {
    return CFG.workPatterns[pat || state.workPattern] || CFG.workPatterns['13:1'];
  }

  function getCityObj(cityName) {
    return CFG.pohCities.find(c => c.name === (cityName || state.pohCity)) || CFG.pohCities[0];
  }

  function getTrvZoneSpec(cityObj) {
    const z = cityObj ? cityObj.zone : 'non_malut';
    return CFG.trvZones[z] || CFG.trvZones.non_malut;
  }

  function calcServiceYears(joinDateObj, refDateObj) {
    if (!joinDateObj || !refDateObj) return { years: 0, months: 0, totalYears: 0 };
    if (refDateObj < joinDateObj) return { years: 0, months: 0, totalYears: 0 };
    let years = refDateObj.getFullYear() - joinDateObj.getFullYear();
    let months = refDateObj.getMonth() - joinDateObj.getMonth();
    if (refDateObj.getDate() < joinDateObj.getDate()) months -= 1;
    if (months < 0) { years -= 1; months += 12; }
    years = Math.max(0, years);
    return { years, months, totalYears: years + (months / 12) };
  }

  function calcCtBracket(joinDateObj, refDateObj) {
    const svc = calcServiceYears(joinDateObj, refDateObj);
    const y = svc.totalYears;
    for (const b of CFG.ctBrackets) {
      if (y >= b.minYears && y < b.maxYears) {
        return { ...b, ...svc };
      }
    }
    const last = CFG.ctBrackets[CFG.ctBrackets.length - 1];
    return { ...last, ...svc };
  }

  function sopHalfDownRound(raw) {
    // Ketentuan resmi BJL: <= 0,5 dibulatkan ke 0 (bawah), > 0,5 dibulatkan ke 1 (atas)
    if (!Number.isFinite(raw) || raw <= 0) return 0;
    const floored = Math.floor(raw + 1e-9);
    const frac = raw - floored;
    return floored + (frac > 0.5 + 1e-9 ? 1 : 0);
  }

  function calcExtraLeaveDays(extendDays, divisor, mode) {
    if (!extendDays || extendDays <= 0 || !divisor) return { raw: 0, days: 0 };
    const raw = extendDays / divisor;
    let days;
    if (mode === 'sop_half_down') days = sopHalfDownRound(raw);
    else if (mode === 'floor') days = Math.floor(raw + 1e-9);
    else if (mode === 'ceil') days = Math.ceil(raw - 1e-9);
    else days = Math.round(raw);
    return { raw, days };
  }

  function calcEarlyLeaveDeduction(earlyDays, divisor) {
    if (!earlyDays || earlyDays <= 0 || !divisor) return { raw: 0, days: 0 };
    const raw = earlyDays / divisor;
    const divKey = String(Number(divisor));
    const tbl = CFG.earlyLeaveTable && CFG.earlyLeaveTable[divKey];
    if (tbl && Object.prototype.hasOwnProperty.call(tbl, String(earlyDays))) {
      return { raw, days: Number(tbl[String(earlyDays)]) };
    }
    // Fallback resmi jika tidak ada di tabel: <= 0,5 -> 0, > 0,5 -> 1
    return { raw, days: sopHalfDownRound(raw) };
  }

  function calcQuarantineCE(quarantineDays, divisor, mode) {
    // Rumus KL/KS: (Jumlah KL + KS) × 50% ÷ pembagi CE, tanpa batasan 42 hari
    if (!quarantineDays || quarantineDays <= 0 || !divisor) {
      return { rawDays: 0, effectiveDays: 0, raw: 0, days: 0 };
    }
    const effectiveDays = quarantineDays * 0.5;
    const ce = calcExtraLeaveDays(effectiveDays, divisor, mode);
    return { rawDays: quarantineDays, effectiveDays, raw: ce.raw, days: ce.days };
  }

  // ---------- CUSTOM LUMPSUM STORAGE (for P6, P7, M8, M9, Y, Z & overrides) ----------
  function getCustomLumpsumStore() {
    try {
      const raw = localStorage.getItem(CUSTOM_LUMPSUM_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (_) {
      return {};
    }
  }

  function saveCustomLumpsumStore(store) {
    try {
      localStorage.setItem(CUSTOM_LUMPSUM_KEY, JSON.stringify(store));
    } catch (_) {}
  }

  function getLumpsumForGradeAndCity(grade, cityName) {
    const groupKey = CFG.gradeToLumpsumGroup[grade] || 'G4';
    const groupMeta = CFG.lumpsumGroups[groupKey] || { label: grade, isCustom: false };
    const cityObj = getCityObj(cityName);
    const customStore = getCustomLumpsumStore();

    const customCity = customStore[groupKey] && customStore[groupKey][cityObj.name];
    if (customCity) {
      const d1 = Number(customCity.departLeg1) || 0;
      const d2 = Number(customCity.departLeg2) || 0;
      const r1 = Number(customCity.returnLeg1) || 0;
      const r2 = Number(customCity.returnLeg2) || 0;
      return {
        groupKey,
        groupLabel: groupMeta.label,
        isConfigured: true,
        isCustomValue: true,
        depart: { leg1: d1, leg2: d2, total: d1 + d2 },
        return: { leg1: r1, leg2: r2, total: r1 + r2 },
        grandTotal: d1 + d2 + r1 + r2
      };
    }

    if (groupMeta.isCustom) {
      return {
        groupKey,
        groupLabel: groupMeta.label,
        isConfigured: false,
        isCustomValue: true,
        depart: { leg1: null, leg2: null, total: null },
        return: { leg1: null, leg2: null, total: null },
        grandTotal: null
      };
    }

    const dep = cityObj.depart[groupKey] || { leg1: 0, leg2: 0, total: 0 };
    const ret = cityObj.return[groupKey] || { leg1: 0, leg2: 0, total: 0 };
    return {
      groupKey,
      groupLabel: groupMeta.label,
      isConfigured: true,
      isCustomValue: false,
      depart: dep,
      return: ret,
      grandTotal: (dep.total || 0) + (ret.total || 0)
    };
  }

  function checkPohSopWarning(grade, cityName) {
    const r = CFG.pohSopRules.restrictedGrades || {};
    if (r[grade] && !r[grade].includes(cityName)) {
      return `Perhatian SOP BJL-H-SOP-HRGA-005T (6.1.2.6): Grade ${grade} memiliki batas POH standar (${r[grade].join(', ')}). Pengecualian wajib persetujuan Head of HR & GA.`;
    }
    const lump = getLumpsumForGradeAndCity(grade, cityName);
    if (lump.isConfigured && lump.grandTotal === 0) {
      return `Catatan Tabel Excel Lumpsum: Kombinasi Grade ${grade} (${lump.groupLabel}) dengan POH ${cityName} bernilai Rp 0 (tidak termasuk dalam jatah lumpsum grup ini).`;
    }
    return '';
  }

  // ---------- CORE BJL SIMULATION ENGINE ----------
  function runSimulation() {
    // Grade selalu mengunci Siklus Roster secara otomatis
    state.rosterCode = getRosterForGrade(state.employeeGrade);

    const startDate = parseISODate(state.startDate) || parseISODate(CFG.defaults.startDate) || new Date();
    const joinDate = parseISODate(state.joinDate);
    const firstOffRefDate = parseISODate(state.firstOffRefDate);
    const ctBracket = calcCtBracket(joinDate, startDate);
    if (state.autoCtFromBracket) {
      state.annualLeaveBalance = ctBracket.days;
    }

    // 12-month display window
    const months = [];
    if (state.viewMode === 'rolling_12') {
      for (let i = 0; i < 12; i++) {
        const d = new Date(startDate.getFullYear(), startDate.getMonth() + i, 1);
        months.push({ year: d.getFullYear(), month: d.getMonth() });
      }
    } else {
      const y = startDate.getFullYear();
      for (let m = 0; m < 12; m++) months.push({ year: y, month: m });
    }

    const windowStart = new Date(months[0].year, months[0].month, 1);
    const lastM = months[months.length - 1];
    const windowEnd = new Date(lastM.year, lastM.month, daysInMonth(lastM.year, lastM.month));
    // Perluas horizon simulasi agar override blok 1 siklus penuh (56–90+ hari) tidak memutus sisa 12 bulan
    const simEnd = addDays(windowEnd, 730);

    const dayMap = new Map();
    const cycles = [];

    // 18 kode status yang wajib bernomor urut (1, 2, dst.) saat berurutan — hanya OFF yang tetap tanpa angka
    const NUMBERED_STATUS_CODES = new Set([
      'S', 'IS', 'A', 'I', 'SL', 'IK', 'DL', 'C', 'CI',
      'CE', 'T', 'TRV', 'R', 'KL', 'KS', 'PH', 'CM', 'TT'
    ]);
    const seqState = { lastBase: null, count: 0, dlCount: 0 };
    const formatSeqCode = (baseCode) => {
      if (!NUMBERED_STATUS_CODES.has(baseCode)) return baseCode;
      if (baseCode === 'DL') {
        seqState.lastBase = 'DL';
        seqState.dlCount += 1;
        seqState.count = seqState.dlCount;
        return `DL${seqState.dlCount}`;
      }
      if (seqState.lastBase === baseCode) {
        seqState.count += 1;
      } else {
        seqState.lastBase = baseCode;
        seqState.count = 1;
      }
      return `${baseCode}${seqState.count}`;
    };
    const resetSeqCode = (resetDl = false) => {
      seqState.lastBase = null;
      seqState.count = 0;
      if (resetDl) seqState.dlCount = 0;
    };

    let curDate = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
    let cycleNum = 1;
    let remainingCT = Math.max(0, clampInt(state.annualLeaveBalance, 0, 60, ctBracket.days));
    let ceBalance = 0;
    let carryOverDlDays = 0;

    while (curDate <= simEnd && cycleNum <= 30) {
      const locked = state.lockedCycles[cycleNum] || null;
      const rosterCode = locked ? locked.rosterCode : state.rosterCode;
      const workPattern = locked ? locked.workPattern : state.workPattern;
      const pohCity = locked ? locked.pohCity : state.pohCity;

      // Extend vs Cuti Percepatan (saling eksklusif per periode)
      let extendDays = clampInt(locked ? locked.extendDays : (state.cycleExtends[cycleNum] || 0), 0, MAX_EXTEND_INPUT, 0);
      let earlyLeaveDays = clampInt(locked ? (locked.earlyLeaveDays ?? 0) : (state.cycleEarlyLeaves[cycleNum] || 0), 0, MAX_EARLY_LEAVE, 0);
      if (earlyLeaveDays > 0) extendDays = 0;

      const baseCpDays = clampInt(locked ? locked.cpDays : (state.cyclePeriodicDays[cycleNum] ?? state.defaultPeriodicDays), 1, 30, 14);
      const rosterSpec = getRosterSpec(rosterCode);
      const patSpec = getPatternSpec(workPattern);
      const cityObj = getCityObj(pohCity);
      const trvSpec = getTrvZoneSpec(cityObj);
      const cosEnabled = locked ? !!locked.cosEnabled : !!state.cycleCosEnabled[cycleNum];

      const siteStart = new Date(curDate.getTime());
      const baseTarget = rosterSpec.siteDays;
      let effectiveSiteTarget = earlyLeaveDays > 0
        ? Math.max(1, baseTarget - earlyLeaveDays)
        : (baseTarget + extendDays);

      let countedDays = carryOverDlDays;
      let regularWorkDays = carryOverDlDays;
      let extendWorkDays = 0;
      let physicalWorkDays = carryOverDlDays;
      let dlWorkDays = carryOverDlDays;
      let skdWorkDays = 0;
      carryOverDlDays = 0;
      let siteOffDays = 0;
      let extendOffDays = 0;
      let resetCount = 0;
      let inResetBlock = false;
      let cmDays = 0;
      let klDays = 0;
      let ksDays = 0;
      let onSiteSlDays = 0;
      let postLeaveSlDays = 0;
      let cpDlShiftDays = 0;
      let slEarlyTriggered = false;
      let slEarlyTriggerDate = null;
      let patternStep = 0; // dipakai jika firstOffRefDate tidak diisi
      const cycleLen = patSpec.workDays + patSpec.offDays;

      // Phase 1: On-Site Period (selalu menghitung Hari Kalender di Site + 19 Kode Status)
      while (countedDays < effectiveSiteTarget && curDate <= simEnd) {
        const iso = toISODate(curDate);
        const ov = state.manualOverrides[iso] || null;
        const isExtend = extendDays > 0 && countedDays >= baseTarget;

        if (ov && CFG.overrideTypes[ov.type]) {
          const ovSpec = CFG.overrideTypes[ov.type];

          // Kasus khusus SL+CP (Sakit Luar Site + Sekalian Cuti syarat H-14)
          if (ovSpec.triggersEarlyLeave) {
            inResetBlock = false;
            const remainingToBase = baseTarget - countedDays;
            if (remainingToBase <= MAX_EARLY_LEAVE) {
              // Memenuhi syarat H-14! Sekalian dicutikan mulai hari ini
              slEarlyTriggered = true;
              slEarlyTriggerDate = new Date(curDate.getTime());
              if (remainingToBase > 0) {
                earlyLeaveDays = Math.min(MAX_EARLY_LEAVE, remainingToBase);
                extendDays = 0;
                effectiveSiteTarget = countedDays;
              } else {
                earlyLeaveDays = 0;
                extendDays = Math.max(0, countedDays - baseTarget);
                effectiveSiteTarget = countedDays;
              }
              resetSeqCode();
              break; // Keluar dari Phase 1 → langsung masuk fase cuti (CP lalu SL1... pasca-CP → X1)
            } else {
              // Belum memenuhi H-14 → diperlakukan sebagai SL reguler on-site (X terhenti, tdk reset)
              const slCode = formatSeqCode('SL');
              onSiteSlDays += 1;
              dayMap.set(iso, {
                date: new Date(curDate.getTime()),
                iso,
                cycle: cycleNum,
                kind: 'sickOffSite',
                code: slCode,
                isOverride: true,
                overrideType: ov.type,
                overrideNote: ov.note || '',
                holiday: getHoliday(iso),
                detail: `Sakit Luar Site (${slCode}) — ⚠️ Belum memenuhi syarat H-14 (sisa target ${remainingToBase} hr > ${MAX_EARLY_LEAVE} hr), diperlakukan sebagai SL reguler: X terhenti di X${countedDays} (tidak reset ke X1)${ov.note ? ' • ' + ov.note : ''}`
              });
              curDate = addDays(curDate, 1);
              continue;
            }
          }

          if (ovSpec.resetsRosterX) {
            // CM (Cuti Mess / Cuti On Site): X reset ke awal (X1 pada hari aktif berikutnya)
            const prevCount = countedDays;
            countedDays = 0;
            seqState.dlCount = 0;
            if (!inResetBlock) {
              resetCount += 1;
              inResetBlock = true;
            }
            if (ov.type === 'cutiMess') cmDays += 1;
            if (!firstOffRefDate) patternStep = 0;
            const displayCode = formatSeqCode(ovSpec.code);
            dayMap.set(iso, {
              date: new Date(curDate.getTime()),
              iso,
              cycle: cycleNum,
              kind: ov.type,
              code: displayCode,
              isOverride: true,
              overrideType: ov.type,
              resetsRosterX: true,
              overrideNote: ov.note || '',
              holiday: getHoliday(iso),
              detail: `${ovSpec.label} (${displayCode}) — Hitungan X di-reset ke awal (dari X${prevCount} → mulai ulang X1 pada hari aktif berikutnya)${ov.note ? ' • ' + ov.note : ''}`
            });
          } else if (ovSpec.countsAsSite) {
            // OFF, S (Sakit SKD), DL (Dinas Luar) -> X Lanjut & tetap terhitung di dalam X
            inResetBlock = false;
            countedDays += 1;
            if (ov.type === 'customOff') {
              siteOffDays += 1;
              if (isExtend) extendOffDays += 1;
            } else if (ov.type === 'duty') {
              dlWorkDays += 1;
              physicalWorkDays += 1;
              if (isExtend) extendWorkDays += 1;
              else regularWorkDays += 1;
            } else if (ov.type === 'sick') {
              skdWorkDays += 1;
              physicalWorkDays += 1;
              if (isExtend) extendWorkDays += 1;
              else regularWorkDays += 1;
            }
            const displayCode = formatSeqCode(ovSpec.code);
            const extTag = (extendDays > 0 && countedDays > baseTarget) ? ` [Extend X${countedDays - baseTarget}]` : '';
            const statusReason = ov.type === 'duty'
              ? 'Dihitung bekerja sebagai X'
              : (ov.type === 'sick'
                  ? 'Sakit saat bekerja disahkan dokter site — Tetap terhitung di dalam X'
                  : 'Hitungan roster X lanjut');
            const nextDetail = `${ovSpec.label} (${displayCode}) — ${statusReason} (Hari ke-${countedDays}/${effectiveSiteTarget}${extTag})${ov.note ? ' • ' + ov.note : ''}`;
            dayMap.set(iso, {
              date: new Date(curDate.getTime()),
              iso,
              cycle: cycleNum,
              kind: ov.type,
              code: displayCode,
              isExtendCell: isExtend,
              isOverride: true,
              overrideType: ov.type,
              overrideNote: ov.note || '',
              holiday: getHoliday(iso),
              detail: nextDetail
            });
            patternStep = (patternStep + 1) % cycleLen;
          } else if (ovSpec.convertsToCE) {
            // KL (Karantina Labuha) & KS (Karantina Site): X terhenti tdk reset, dikonversi ke CE (50% ÷ pembagi CE, tanpa batas 42 hr)
            inResetBlock = false;
            if (ov.type === 'quarantineLabuha') klDays += 1;
            else ksDays += 1;
            const qNum = klDays + ksDays;
            const displayCode = formatSeqCode(ovSpec.code);
            dayMap.set(iso, {
              date: new Date(curDate.getTime()),
              iso,
              cycle: cycleNum,
              kind: ov.type,
              code: displayCode,
              isOverride: true,
              overrideType: ov.type,
              convertsToCE: true,
              overrideNote: ov.note || '',
              holiday: getHoliday(iso),
              detail: `${ovSpec.label} (${displayCode}) — Hari karantina ke-${qNum} (X tertahan di X${countedDays}/${effectiveSiteTarget}; konversi 50% ÷ ${String(rosterSpec.extraLeaveDivisor).replace('.', ',')} ke CE tanpa batas 42 hr)${ov.note ? ' • ' + ov.note : ''}`
            });
          } else if (ovSpec.isSickOffSite) {
            // SL (Sakit di Luar Site) di tengah masa on-site: SL1, SL2... X terhenti, tdk reset ke X1 (masuk lagi lanjut X berikutnya)
            inResetBlock = false;
            const slCode = formatSeqCode('SL');
            onSiteSlDays += 1;
            dayMap.set(iso, {
              date: new Date(curDate.getTime()),
              iso,
              cycle: cycleNum,
              kind: 'sickOffSite',
              code: slCode,
              isOverride: true,
              overrideType: ov.type,
              overrideNote: ov.note || '',
              holiday: getHoliday(iso),
              detail: `Sakit di Luar Site (${slCode}) — X terhenti di X${countedDays}/${effectiveSiteTarget} (tidak reset ke X1; masuk site kembali lanjut X${countedDays + 1})${ov.note ? ' • ' + ov.note : ''}`
            });
          } else {
            // IS, A, I, IK, PH, TT, R, serta C/CI/CE/T/TRV manual: X terhenti, tdk reset ke X1
            inResetBlock = false;
            const displayCode = formatSeqCode(ovSpec.code);
            dayMap.set(iso, {
              date: new Date(curDate.getTime()),
              iso,
              cycle: cycleNum,
              kind: ov.type,
              code: displayCode,
              isOverride: true,
              overrideType: ov.type,
              overrideNote: ov.note || '',
              holiday: getHoliday(iso),
              detail: `${ovSpec.label} (${displayCode}) — ${ovSpec.actionSummary || 'X terhenti, tidak reset ke X1'} (Tertahan di X${countedDays}/${effectiveSiteTarget})${ov.note ? ' • ' + ov.note : ''}`
            });
          }
        } else {
          inResetBlock = false;
          resetSeqCode(true);
          // Tentukan hari OFF berdasarkan Tanggal Acuan Hari OFF Pertama (jika diisi) atau step dari startDate
          let isPatternOff = false;
          if (firstOffRefDate) {
            const diff = diffCalendarDays(curDate, firstOffRefDate);
            const mod = ((diff % cycleLen) + cycleLen) % cycleLen;
            isPatternOff = mod < patSpec.offDays;
          } else {
            isPatternOff = patternStep >= patSpec.workDays;
          }

          if (isPatternOff) {
            siteOffDays += 1;
            countedDays += 1;
            const extIdx = countedDays - baseTarget;
            const isOverSopDay = isExtend && extIdx > MAX_EXTEND_SOP;
            if (isExtend) extendOffDays += 1;
            const offKind = isExtend ? (isOverSopDay ? 'extendOverSop' : 'extendOff') : 'offSite';
            dayMap.set(iso, {
              date: new Date(curDate.getTime()),
              iso,
              cycle: cycleNum,
              kind: offKind,
              code: CFG.codes.off,
              holiday: getHoliday(iso),
              detail: isExtend
                ? `OFF Pola ${workPattern} di Masa Extend (Extend hari ke-${extIdx}/${extendDays} • Total site ke-${countedDays}/${effectiveSiteTarget}${isOverSopDay ? ' • ⚠️ Melebihi Batas SOP ' + MAX_EXTEND_SOP + ' hr!' : ''})`
                : `OFF Pola ${workPattern} di Site (Hari siklus ke-${countedDays}/${effectiveSiteTarget} — X Lanjut)`
            });
          } else {
            physicalWorkDays += 1;
            countedDays += 1;
            if (isExtend) {
              extendWorkDays += 1;
              // Setelah X maksimal roster (X56/X63/X70), langsung hitung ulang X1, X2... dengan blok warna gelap
              const extDayNum = countedDays - baseTarget;
              const isOverSopDay = extDayNum > MAX_EXTEND_SOP;
              const cellKind = isOverSopDay ? 'extendOverSop' : 'extendWork';
              dayMap.set(iso, {
                date: new Date(curDate.getTime()),
                iso,
                cycle: cycleNum,
                kind: cellKind,
                code: `${CFG.codes.work}${extDayNum}`,
                isExtendCell: true,
                extendIndex: extDayNum,
                totalSiteIndex: countedDays,
                holiday: getHoliday(iso),
                detail: isOverSopDay
                  ? `⚠️ Extend On-Site X${extDayNum} — MELEBIHI BATAS SOP X${MAX_EXTEND_SOP}! (Total hari site ke-${countedDays}/${effectiveSiteTarget} • Hak CE ÷ ${rosterSpec.extraLeaveDivisor})`
                  : `Extend On-Site X${extDayNum} dari ${extendDays} hr (Maks SOP X${MAX_EXTEND_SOP} • Total hari site ke-${countedDays}/${effectiveSiteTarget} • Hak CE ÷ ${rosterSpec.extraLeaveDivisor})`
              });
            } else {
              regularWorkDays += 1;
              const earlyNote = earlyLeaveDays > 0 ? ` • Percepatan H-${earlyLeaveDays} (Target X${effectiveSiteTarget})` : '';
              dayMap.set(iso, {
                date: new Date(curDate.getTime()),
                iso,
                cycle: cycleNum,
                kind: 'work',
                code: `${CFG.codes.work}${countedDays}`,
                holiday: getHoliday(iso),
                detail: `Hari Kerja On-Site (${rosterCode}, Pola ${workPattern}) ke-${countedDays}/${effectiveSiteTarget}${earlyNote}`
              });
            }
          }
          patternStep = (patternStep + 1) % cycleLen;
        }
        curDate = addDays(curDate, 1);
      }

      // Jika horizon simulasi tercapai sebelum target on-site terpenuhi, hentikan agar siklus tidak terpotong semu
      if (curDate > simEnd && countedDays < effectiveSiteTarget) {
        break;
      }

      // Hitung potongan CP & hak CE SETELAH Phase 1 selesai (agar SL+CP H-14 & konversi KL/KS langsung masuk siklus ini)
      const earlyCalc = calcEarlyLeaveDeduction(earlyLeaveDays, rosterSpec.extraLeaveDivisor);
      const earlyDeductionDays = earlyCalc.days;
      const effectiveCpDays = Math.max(1, baseCpDays - earlyDeductionDays);

      const cosDays = cosEnabled
        ? clampInt(locked ? (locked.cosDays ?? 1) : (state.cycleCosDays[cycleNum] ?? 1), 1, effectiveCpDays, 1)
        : 0;
      const cashedCpDays = cosEnabled ? Math.max(0, effectiveCpDays - cosDays) : 0;
      const actualCpDays = cosEnabled ? 0 : effectiveCpDays;

      // Hak CE dari Extend + Hak CE dari Karantina KL/KS (50% ÷ pembagi CE, tanpa batas 42 hr)
      const ceCalc = calcExtraLeaveDays(extendDays, rosterSpec.extraLeaveDivisor, state.extraLeaveRounding);
      const quarantineDays = klDays + ksDays;
      const qCeCalc = calcQuarantineCE(quarantineDays, rosterSpec.extraLeaveDivisor, state.extraLeaveRounding);
      const earnedCEFromExtend = ceCalc.days;
      const earnedCEFromQuarantine = qCeCalc.days;
      const earnedCE = earnedCEFromExtend + earnedCEFromQuarantine;

      const ceBalanceBefore = ceBalance;
      const ceAvailable = ceBalanceBefore + earnedCE;

      // Jika COS aktif, tidak ambil CE/CT karena setelah istirahat COS langsung masuk X1 (saldo CE & CT tetap utuh)
      const reqCE = cosEnabled ? 0 : clampInt(locked ? (locked.ceDays ?? 0) : (state.ceAllocations[cycleNum] || 0), 0, 90, 0);
      const actualCE = Math.min(reqCE, ceAvailable);
      ceBalance = ceAvailable - actualCE;

      const reqCT = cosEnabled ? 0 : clampInt(locked ? locked.ctDays : (state.ctAllocations[cycleNum] || 0), 0, 30, 0);
      const actualCT = Math.min(reqCT, remainingCT);
      remainingCT -= actualCT;

      // SOP Extend 42 hari check (KHUSUS Extend; Karantina KL/KS TIDAK terkena batas 42 hari)
      const overSopExtendDays = Math.max(0, extendDays - MAX_EXTEND_SOP);
      const isExtendOverSop = overSopExtendDays > 0;

      // Travel split (COS = tanpa TRV; Non-COS ikut zona POH: TRV 0 = 0+0, TRV 1 = 1+1, TRV 2 = 2+2)
      const trvDepartDays = cosEnabled ? 0 : trvSpec.trvDepart;
      const trvReturnDays = cosEnabled ? 0 : trvSpec.trvReturn;

      const siteEnd = addDays(curDate, -1);
      const departDate = new Date(curDate.getTime());
      const holidaysInLeave = [];

      const pushLeaveDay = (kind, code, detail, extraProps) => {
        if (curDate > simEnd) return;
        const iso = toISODate(curDate);
        const hol = getHoliday(iso);
        if (hol) holidaysInLeave.push({ iso, ...hol });
        dayMap.set(iso, {
          date: new Date(curDate.getTime()),
          iso,
          cycle: cycleNum,
          kind,
          code,
          holiday: hol,
          detail,
          ...(extraProps || {})
        });
        curDate = addDays(curDate, 1);
      };

      // Override manual di fase TRV / COS / CP / CE / CT (tetap menjaga SL+CP H-14 agar TRV+CP berjalan dulu)
      const pushManualLeaveOverride = (slotLabel, allowSlEarly) => {
        if (curDate > simEnd) return false;
        const iso = toISODate(curDate);
        const ov = state.manualOverrides[iso] || null;
        if (!ov || !CFG.overrideTypes[ov.type]) return false;
        const ovSpec = CFG.overrideTypes[ov.type];
        if (!allowSlEarly && slEarlyTriggered && ovSpec.triggersEarlyLeave) return false;
        const baseCode = ovSpec.isSickOffSite ? 'SL' : ovSpec.code;
        const displayCode = formatSeqCode(baseCode);
        if (ovSpec.isSickOffSite) postLeaveSlDays += 1;
        if (ov.type === 'duty') carryOverDlDays += 1;
        pushLeaveDay(
          ovSpec.isSickOffSite ? 'sickOffSite' : ov.type,
          displayCode,
          `${ovSpec.label} (${displayCode}) — ${ov.type === 'duty' ? 'Dihitung bekerja sebagai X (lanjut ke siklus berikutnya) pada slot ' + slotLabel : 'Ubah manual pada slot ' + slotLabel}${ov.note ? ' • ' + ov.note : ''}`,
          { isOverride: true, overrideType: ov.type, overrideNote: ov.note || '', replacedSlot: slotLabel }
        );
        return true;
      };

      const consumePostLeaveSL = () => {
        while (curDate <= simEnd) {
          const iso = toISODate(curDate);
          const ov = state.manualOverrides[iso] || null;
          const ovSpec = ov ? CFG.overrideTypes[ov.type] : null;
          if (ovSpec && ovSpec.isSickOffSite) {
            const slCode = formatSeqCode('SL');
            postLeaveSlDays += 1;
            pushLeaveDay(
              'sickOffSite',
              slCode,
              `Sakit di Luar Site pasca-CP (${slCode}) — Terjadi saat/setelah menjalankan cuti → saat sembuh & masuk site otomatis RESET ke X1${slEarlyTriggered ? ' [Lanjutan SL+CP H-' + earlyLeaveDays + ']' : ''}${ov.note ? ' • ' + ov.note : ''}`,
              { isOverride: true, overrideType: ov.type, overrideNote: ov.note || '', isPostLeaveSL: true }
            );
          } else {
            break;
          }
        }
      };

      if (cosEnabled) {
        // Phase COS: Cuti On Site di Mess (COS1, COS2...; min. 1 hari, bukan X, tanpa TRV, sisa CP diuangkan, besok langsung X1)
        const cosPrefix = CFG.codes.cosLeave || 'COS';
        for (let i = 1; i <= cosDays && curDate <= simEnd; i++) {
          if (pushManualLeaveOverride(`${cosPrefix}${i}`, false)) continue;
          resetSeqCode();
          const cosCode = `${cosPrefix}${i}`;
          pushLeaveDay(
            'cosLeave',
            cosCode,
            `Cuti On Site (${cosCode}) di Mess hari ke-${i} dari ${cosDays} (Bukan X • Sisa CP diuangkan: ${cashedCpDays} hr • Tanpa TRV • Setelah COS langsung X1)`
          );
        }
        consumePostLeaveSL();
      } else {
        // Phase 2: TRV Depart — dapat diubah manual (contoh TRV1 -> DL1 / TT1)
        for (let i = 1; i <= trvDepartDays && curDate <= simEnd; i++) {
          if (pushManualLeaveOverride(`TRV Berangkat ${i}`, false)) continue;
          resetSeqCode();
          const slTag = slEarlyTriggered ? ` [Dipicu SL+CP H-${earlyLeaveDays}]` : '';
          pushLeaveDay(
            'trvDepart',
            `${CFG.codes.trvDepart}${i}`,
            `Travel Berangkat ${CFG.codes.trvDepart}${i} (Site → ${cityObj.name} • ${trvSpec.trvCode} — ${trvDepartDays} hr brgkt + ${trvReturnDays} hr balik)${slTag}`
          );
        }

        // Phase 3: Cuti Periodik (CP1, CP2...) — jika di tengah CP diinput DL (duty), CP bergeser (CP1 CP2 DL1 DL2 CP3 CP4)
        let cpServed = 0;
        while (cpServed < actualCpDays && curDate <= simEnd) {
          const iso = toISODate(curDate);
          const ov = state.manualOverrides[iso] || null;
          if (ov && ov.type === 'duty') {
            const dlCode = formatSeqCode('DL');
            cpDlShiftDays += 1;
            carryOverDlDays += 1;
            pushLeaveDay(
              'duty',
              dlCode,
              `Dinas Luar (${dlCode}) di tengah Cuti Periodik — Dihitung bekerja sebagai X (lanjut ke siklus berikutnya) & jadwal CP bergeser${ov.note ? ' • ' + ov.note : ''}`,
              { isOverride: true, overrideType: ov.type, overrideNote: ov.note || '', shiftedCp: true }
            );
            continue; // cpServed tidak bertambah sehingga CP tetap genap dan berlanjut CP3, CP4...
          }
          if (pushManualLeaveOverride(`${CFG.codes.periodicLeave}${cpServed + 1}`, false)) {
            cpServed += 1;
            continue;
          }
          resetSeqCode();
          cpServed += 1;
          const cpCode = `${CFG.codes.periodicLeave}${cpServed}`;
          const earlyTag = slEarlyTriggered
            ? ` [SL+CP Syarat H-${earlyLeaveDays} — sekalian cuti, potong ${earlyDeductionDays} hr dari ${baseCpDays} hr; sisa SL pasca-CP lanjut SL1...]`
            : (earlyLeaveDays > 0 ? ` [Percepatan H-${earlyLeaveDays}, potong ${earlyDeductionDays} hr dari ${baseCpDays} hr]` : '');
          pushLeaveDay(
            'periodicLeave',
            cpCode,
            `Cuti Periodik ${cpCode} (${rosterCode}) hari ke-${cpServed} dari ${actualCpDays}${earlyTag}`
          );
        }

        // Phase 4: Cuti Ekstra (CE1, CE2...) — dapat diubah manual
        for (let i = 1; i <= actualCE && curDate <= simEnd; i++) {
          if (pushManualLeaveOverride(`${CFG.codes.extraLeave}${i}`, false)) continue;
          resetSeqCode();
          const ceCode = `${CFG.codes.extraLeave}${i}`;
          pushLeaveDay(
            'extraLeave',
            ceCode,
            `Pemakaian Cuti Ekstra ${ceCode} hari ke-${i} dari ${actualCE} (Sisa Saldo CE setelah periode ini: ${ceBalance} hr)`
          );
        }

        // Phase 5: Cuti Tahunan (CT1, CT2...) — dapat diubah manual
        for (let i = 1; i <= actualCT && curDate <= simEnd; i++) {
          if (pushManualLeaveOverride(`${CFG.codes.annualLeave}${i}`, false)) continue;
          resetSeqCode();
          const ctCode = `${CFG.codes.annualLeave}${i}`;
          pushLeaveDay(
            'annualLeave',
            ctCode,
            `Cuti Tahunan ${ctCode} hari ke-${i} dari ${actualCT}`
          );
        }

        // Phase 5B: SL Pasca-CP (Contoh 1 & 2 kode.xlsx — SL1, SL2... setelah CP terakhir, lalu masuk site reset X1)
        consumePostLeaveSL();

        // Phase 6: TRV Return — dapat diubah manual (contoh CP14 TRV1 -> CP14 DL1 atau CP14 TT1)
        for (let i = 1; i <= trvReturnDays && curDate <= simEnd; i++) {
          if (pushManualLeaveOverride(`TRV Kembali ${i}`, true)) continue;
          resetSeqCode();
          pushLeaveDay(
            'trvReturn',
            `${CFG.codes.trvReturn}${i}`,
            `Travel Kembali ${CFG.codes.trvReturn}${i} (${cityObj.name} → Site • ${trvSpec.trvCode} — ${trvDepartDays} hr brgkt + ${trvReturnDays} hr balik)`
          );
        }
      }

      const leaveEndDate = addDays(curDate, -1);
      const returnSiteDate = new Date(curDate.getTime());
      const totalAwayDays = Math.max(0, diffCalendarDays(returnSiteDate, departDate));

      const rawLumpsum = getLumpsumForGradeAndCity(state.employeeGrade, cityObj.name);
      const lumpsum = cosEnabled
        ? {
            ...rawLumpsum,
            isCosSkipped: true,
            isConfigured: true,
            depart: { leg1: 0, leg2: 0, total: 0 },
            return: { leg1: 0, leg2: 0, total: 0 },
            grandTotal: 0
          }
        : rawLumpsum;

      if (departDate <= windowEnd || siteStart <= windowEnd) {
        cycles.push({
          cycle: cycleNum,
          isLocked: !!locked,
          rosterCode,
          rosterDivisor: rosterSpec.extraLeaveDivisor,
          workPattern,
          pohCity: cityObj.name,
          pohRegion: cityObj.region,
          trvZone: trvSpec,
          siteStart,
          siteEnd,
          baseTarget,
          effectiveSiteTarget,
          extendDays,
          overSopExtendDays,
          isExtendOverSop,
          earlyLeaveDays,
          earlyDeductionRaw: earlyCalc.raw,
          earlyDeductionDays,
          slEarlyTriggered,
          slEarlyTriggerDate,
          onSiteSlDays,
          postLeaveSlDays,
          totalSlDays: onSiteSlDays + postLeaveSlDays,
          cpDlShiftDays,
          klDays,
          ksDays,
          quarantineDays,
          quarantineEffectiveDays: qCeCalc.effectiveDays,
          quarantineCeRaw: qCeCalc.raw,
          earnedCEFromExtend,
          earnedCEFromQuarantine,
          cosEnabled,
          cosDays,
          cashedCpDays,
          resetCount,
          cmDays,
          regularWorkDays,
          extendWorkDays,
          physicalWorkDays,
          dlWorkDays,
          skdWorkDays,
          siteOffDays,
          extendOffDays,
          totalSiteX: physicalWorkDays + siteOffDays,
          departDate,
          leaveEndDate,
          returnSiteDate,
          trvDepartDays,
          trvReturnDays,
          trvTotalDays: trvDepartDays + trvReturnDays,
          baseCpDays,
          effectiveCpDays,
          cpDays: actualCpDays,
          ceRaw: ceCalc.raw,
          earnedCE,
          ceBalanceBefore,
          ceAvailable,
          ceDays: actualCE,
          ceBalanceAfter: ceBalance,
          ctDays: actualCT,
          totalAwayDays,
          lumpsum,
          holidaysInLeave,
          departsInWindow: departDate >= windowStart && departDate <= windowEnd
        });
      }

      cycleNum += 1;
    }

    // Build 12 x 31 matrix — sinkron 100% antara sel matriks, m.stats, dan totals
    const totals = {
      work: 0, regularWork: 0, extendWork: 0, extendOverSop: 0,
      offSite: 0, extendOff: 0, totalSiteX: 0, dl: 0, skd: 0,
      trv: 0, cp: 0, cos: 0, ce: 0, ct: 0,
      kl: 0, ks: 0, sl: 0, cm: 0,
      overrides: 0, holidaysOnWork: 0
    };

    const matrixMonths = months.map(({ year, month }) => {
      const dim = daysInMonth(year, month);
      const stats = { work: 0, regularWork: 0, extendWork: 0, off: 0, totalSiteX: 0, dl: 0, skd: 0, trv: 0, cp: 0, cos: 0, ce: 0, ct: 0 };
      const cells = [];

      for (let d = 1; d <= 31; d++) {
        if (d > dim) {
          cells.push({ kind: 'nonDate', code: '', iso: null, day: d });
          continue;
        }
        const dt = new Date(year, month, d);
        const iso = toISODate(dt);
        const hol = getHoliday(iso);
        if (dt < startDate) {
          cells.push({ kind: 'preStart', code: '', iso, date: dt, day: d, holiday: hol, detail: 'Sebelum tanggal mulai roster' });
          continue;
        }
        const entry = dayMap.get(iso) || { kind: 'preStart', code: '', iso, date: dt, holiday: hol, detail: '-' };
        cells.push({ ...entry, day: d });

        if (entry.isOverride) {
          totals.overrides++;
        }

        if (entry.kind === 'work') {
          stats.work++; stats.regularWork++;
          totals.work++; totals.regularWork++;
          if (hol) totals.holidaysOnWork++;
        } else if (entry.kind === 'extendWork') {
          stats.work++; stats.extendWork++;
          totals.work++; totals.extendWork++;
          if (hol) totals.holidaysOnWork++;
        } else if (entry.kind === 'extendOverSop') {
          if (entry.code === CFG.codes.off) {
            stats.off++; totals.offSite++; totals.extendOff++;
          } else {
            stats.work++; stats.extendWork++;
            totals.work++; totals.extendWork++; totals.extendOverSop++;
            if (hol) totals.holidaysOnWork++;
          }
        } else if (entry.kind === 'duty') {
          stats.dl++; totals.dl++;
          if (entry.isExtendCell) {
            stats.work++; stats.extendWork++;
            totals.work++; totals.extendWork++;
          } else {
            stats.work++; stats.regularWork++;
            totals.work++; totals.regularWork++;
          }
          if (hol) totals.holidaysOnWork++;
        } else if (entry.kind === 'sick') {
          stats.skd++; totals.skd++;
          if (entry.isExtendCell) {
            stats.work++; stats.extendWork++;
            totals.work++; totals.extendWork++;
          } else {
            stats.work++; stats.regularWork++;
            totals.work++; totals.regularWork++;
          }
          if (hol) totals.holidaysOnWork++;
        } else if (entry.kind === 'offSite' || entry.kind === 'customOff') {
          stats.off++; totals.offSite++;
        } else if (entry.kind === 'extendOff') {
          stats.off++; totals.offSite++; totals.extendOff++;
        } else if (entry.kind === 'trvDepart' || entry.kind === 'trvReturn' || entry.kind === 'travelManual') {
          stats.trv++; totals.trv++;
        } else if (entry.kind === 'periodicLeave' || entry.kind === 'leaveManual') {
          stats.cp++; totals.cp++;
        } else if (entry.kind === 'cosLeave') {
          stats.cos++; totals.cos++;
        } else if (entry.kind === 'extraLeave' || entry.kind === 'extraLeaveManual') {
          stats.ce++; totals.ce++;
        } else if (entry.kind === 'annualLeave' || entry.kind === 'annualLeaveManual') {
          stats.ct++; totals.ct++;
        } else if (entry.isOverride) {
          if (entry.kind === 'quarantineLabuha') totals.kl++;
          else if (entry.kind === 'quarantineSite') totals.ks++;
          else if (entry.kind === 'sickOffSite') totals.sl++;
          else if (entry.kind === 'cutiMess') { totals.cm++; stats.cos++; totals.cos++; }
        }
      }

      stats.totalSiteX = stats.work + stats.off;

      return {
        year,
        month,
        label: `${CFG.labels.monthNamesShort[month]} ${year}`,
        cells,
        stats
      };
    });

    totals.totalSiteX = totals.work + totals.offSite;

    const visibleCycles = cycles.filter(c => c.departsInWindow);
    const totalLumpsumDepart = visibleCycles.reduce((s, c) => s + (c.lumpsum.depart.total || 0), 0);
    const totalLumpsumReturn = visibleCycles.reduce((s, c) => s + (c.lumpsum.return.total || 0), 0);
    const totalLumpsumAll = visibleCycles.reduce((s, c) => s + (c.lumpsum.grandTotal || 0), 0);
    const anyUnconfiguredLumpsum = visibleCycles.some(c => !c.cosEnabled && !c.lumpsum.isConfigured);
    const flightCount = visibleCycles.filter(c => !c.cosEnabled && c.trvZone.hasFlightTicket).length;

    const totalEarnedCEFromExtend = visibleCycles.reduce((s, c) => s + c.earnedCEFromExtend, 0);
    const totalEarnedCEFromQuarantine = visibleCycles.reduce((s, c) => s + c.earnedCEFromQuarantine, 0);
    const totalEarnedCE = visibleCycles.reduce((s, c) => s + c.earnedCE, 0);
    const totalQuarantineDays = visibleCycles.reduce((s, c) => s + c.quarantineDays, 0);
    const totalUsedCE = visibleCycles.reduce((s, c) => s + c.ceDays, 0);
    const remainingCE = visibleCycles.length ? visibleCycles[visibleCycles.length - 1].ceBalanceAfter : ceBalance;
    const overSopCycles = visibleCycles.filter(c => c.isExtendOverSop);
    const overSopCyclesCount = overSopCycles.length;
    const maxCycleExtendDays = visibleCycles.reduce((m, c) => Math.max(m, c.extendDays), 0);
    const totalCashedCpDays = visibleCycles.reduce((s, c) => s + c.cashedCpDays, 0);
    const totalCosCycles = visibleCycles.filter(c => c.cosEnabled).length;
    const totalEarlyCycles = visibleCycles.filter(c => c.earlyLeaveDays > 0).length;

    return {
      startDate,
      joinDate,
      firstOffRefDate,
      ctBracket,
      remainingCT,
      usedCT: Math.max(0, state.annualLeaveBalance - remainingCT),
      totalEarnedCEFromExtend,
      totalEarnedCEFromQuarantine,
      totalQuarantineDays,
      totalEarnedCE,
      totalUsedCE,
      remainingCE,
      overSopCyclesCount,
      maxCycleExtendDays,
      totalCashedCpDays,
      totalCosCycles,
      totalEarlyCycles,
      cityObj: getCityObj(state.pohCity),
      trvSpec: getTrvZoneSpec(getCityObj(state.pohCity)),
      rosterSpec: getRosterSpec(state.rosterCode),
      patternSpec: getPatternSpec(state.workPattern),
      months: matrixMonths,
      cycles,
      visibleCycles,
      totals,
      totalLumpsumDepart,
      totalLumpsumReturn,
      totalLumpsumAll,
      anyUnconfiguredLumpsum,
      flightCount,
      dayMap
    };
  }

  // ---------- RENDERING ----------
  function renderSignatures() {
    const sigGrid = document.getElementById('bjlPrintSignatures');
    if (!sigGrid) return;
    let sigs = CFG.signatures;
    try {
      const saved = localStorage.getItem(SIG_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length) sigs = parsed;
      }
    } catch (_) {}

    sigGrid.innerHTML = sigs.map(s => `
      <div class="sig-box">
        <div>${escapeHtml(s.title)}</div>
        <div class="sig-space"></div>
        <div><strong>${escapeHtml(s.role)}</strong></div>
        ${s.name ? `<div class="sig-name-sub">(${escapeHtml(s.name)})</div>` : ''}
      </div>
    `).join('');
  }

  function renderStaticControls() {
    // Grades dropdown (tampilkan mapping roster agar langsung terbaca)
    const gradeSel = document.getElementById('bjlGrade');
    if (gradeSel) {
      gradeSel.innerHTML = CFG.grades.map(g => {
        const gk = CFG.gradeToLumpsumGroup[g];
        const isCustom = CFG.lumpsumGroups[gk]?.isCustom;
        const rCode = getRosterForGrade(g);
        return `<option value="${escapeHtml(g)}">${escapeHtml(g)} → ${escapeHtml(rCode)}${isCustom ? ' (Tarif Mandiri)' : ''}</option>`;
      }).join('');
    }

    // Roster dropdown (terkunci otomatis oleh Grade)
    const rosterSel = document.getElementById('bjlRoster');
    if (rosterSel) {
      rosterSel.innerHTML = Object.values(CFG.rosters).map(r =>
        `<option value="${r.code}">${escapeHtml(r.label)} — CP ${r.periodicLeaveDays} hr, Pembagi CE ${String(r.extraLeaveDivisor).replace('.', ',')}</option>`
      ).join('');
      rosterSel.disabled = true;
    }

    // Work pattern dropdown
    const patSel = document.getElementById('bjlPattern');
    if (patSel) {
      patSel.innerHTML = Object.entries(CFG.workPatterns).map(([k, v]) =>
        `<option value="${k}">${escapeHtml(v.label)}</option>`
      ).join('');
    }

    // POH Cities grouped by region
    const pohSel = document.getElementById('bjlPohCity');
    if (pohSel) {
      const groups = {};
      CFG.pohCities.forEach(c => {
        if (!groups[c.region]) groups[c.region] = [];
        groups[c.region].push(c);
      });
      pohSel.innerHTML = Object.entries(groups).map(([reg, list]) => {
        const opts = list.map(c => {
          const z = CFG.trvZones[c.zone];
          return `<option value="${escapeHtml(c.name)}">${escapeHtml(c.name)} — ${escapeHtml(z.trvCode || ('TRV ' + z.trvDays))} (${z.trvDepart}+${z.trvReturn}=${z.trvDays} hr PP)${z.hasFlightTicket ? ' + Pesawat' : ''}</option>`;
        }).join('');
        return `<optgroup label="${escapeHtml(reg)}">${opts}</optgroup>`;
      }).join('');
    }

    // Terms list
    const termsEl = document.getElementById('bjlLumpsumTermsList');
    if (termsEl) {
      termsEl.innerHTML = CFG.lumpsumTerms.map(t => `<li>${escapeHtml(t)}</li>`).join('');
    }

    renderLegend();
    renderStatusCodeRef();
    renderSignatures();
  }

  function renderStatusCodeRef() {
    const tbody = document.getElementById('bjlStatusCodeRefTbody');
    if (!tbody || !Array.isArray(CFG.statusCodeReference)) return;
    // Map code -> color key
    const codeToColorKey = {};
    Object.entries(CFG.overrideTypes || {}).forEach(([k, sp]) => {
      if (!codeToColorKey[sp.code]) codeToColorKey[sp.code] = k;
    });
    tbody.innerHTML = CFG.statusCodeReference.map((row, idx) => {
      const ck = codeToColorKey[row.code];
      const col = (ck && CFG.colors[ck]) ? CFG.colors[ck] : { bg: '#F1F5F9', text: '#0F172A', border: '#CBD5E1' };
      return `
        <tr>
          <td style="text-align:center;color:#64748B;">${idx + 1}</td>
          <td><span class="bjl-code-pill" style="background:${col.bg};color:${col.text};border-color:${col.border};">${escapeHtml(row.code)}</span></td>
          <td><strong>${escapeHtml(row.keterangan)}</strong></td>
          <td>${escapeHtml(row.action)}</td>
          <td class="bjl-ref-example">${row.contoh ? escapeHtml(row.contoh) : '<span style="color:#94A3B8;">—</span>'}</td>
        </tr>
      `;
    }).join('');
  }

  function renderLegend() {
    const bar = document.getElementById('bjlLegendBar');
    if (!bar) return;
    const keys = [
      'work', 'offSite', 'extendWork', 'extendOff', 'extendOverSop',
      'trvDepart', 'periodicLeave', 'cosLeave', 'cutiMess', 'extraLeave', 'annualLeave', 'trvReturn',
      'sick', 'duty', 'sickNoDoc', 'sickOffSite', 'quarantineLabuha', 'quarantineSite',
      'permit', 'specialPermit', 'alpha', 'legalProcess', 'noTransport'
    ];
    bar.innerHTML = keys.map(k => {
      const sp = CFG.colors[k];
      if (!sp) return '';
      return `
        <div class="legend-item">
          <span class="legend-swatch" style="background:${sp.bg};border-color:${sp.border};"></span>
          <span>${escapeHtml(sp.label)}</span>
        </div>
      `;
    }).join('') + `
      <div class="legend-item"><span class="legend-holiday-dot nat"></span><span>Libur Nasional</span></div>
      <div class="legend-item"><span class="legend-holiday-dot jnt"></span><span>Cuti Bersama</span></div>
    `;
  }

  function syncFormInputs() {
    const setVal = (id, v) => { const el = document.getElementById(id); if (el && el.value !== String(v ?? '')) el.value = String(v ?? ''); };
    setVal('bjlName', state.employeeName);
    setVal('bjlNik', state.employeeNik);
    setVal('bjlDept', state.employeeDepartment);
    setVal('bjlRole', state.employeeRole);
    setVal('bjlGrade', state.employeeGrade);
    setVal('bjlRoster', state.rosterCode);
    setVal('bjlPattern', state.workPattern);
    setVal('bjlFirstOffRefDate', state.firstOffRefDate);
    setVal('bjlPohCity', state.pohCity);
    setVal('bjlJoinDate', state.joinDate);
    setVal('bjlStartDate', state.startDate);
    setVal('bjlCtBalance', state.annualLeaveBalance);
    setVal('bjlDefaultCP', state.defaultPeriodicDays);
    setVal('bjlCeRounding', state.extraLeaveRounding);
    setVal('bjlViewMode', state.viewMode);

    // Pastikan Siklus Roster selalu terkunci mengikuti Grade
    const rosterSel = document.getElementById('bjlRoster');
    if (rosterSel) rosterSel.disabled = true;

    const autoChk = document.getElementById('bjlAutoCt');
    if (autoChk) autoChk.checked = !!state.autoCtFromBracket;
    const ctInp = document.getElementById('bjlCtBalance');
    if (ctInp) ctInp.disabled = !!state.autoCtFromBracket;

    const holChk = document.getElementById('bjlShowHolidays');
    if (holChk) holChk.checked = !!state.showHolidays;
  }

  function renderHintsAndPrintBar(sim) {
    // Tenure & CT bracket hint + POH change eligibility
    const hintEl = document.getElementById('bjlTenureHint');
    if (hintEl) {
      const b = sim.ctBracket;
      let pohChangeMsg = '';
      if (sim.joinDate) {
        const elig1 = new Date(sim.joinDate.getFullYear() + 2, sim.joinDate.getMonth(), sim.joinDate.getDate());
        const isElig = sim.startDate >= elig1;
        pohChangeMsg = isElig
          ? ` • Perubahan POH: <strong>Memenuhi syarat masa kerja ≥ 2 thn</strong> (per 2 thn, berlaku tgl 1 bln berikutnya).`
          : ` • Perubahan POH: <strong>Eligible mulai ${formatDateID(elig1, true)}</strong> (min. 2 thn masa kerja).`;
      }
      hintEl.innerHTML = `Grade <strong>${escapeHtml(state.employeeGrade)}</strong> mengunci Roster <strong>${escapeHtml(state.rosterCode)}</strong> (Target ${sim.rosterSpec.siteDays} hr • Pembagi CE/Percepatan ÷${String(sim.rosterSpec.extraLeaveDivisor).replace('.', ',')}). Masa kerja: <strong>${b.years} thn ${b.months} bln</strong> → Bracket CT: <strong>${b.days} hari</strong>.${pohChangeMsg}`;
    }

    // POH & Lumpsum preview hint
    const pohHint = document.getElementById('bjlPohHint');
    if (pohHint) {
      const lump = getLumpsumForGradeAndCity(state.employeeGrade, state.pohCity);
      const warn = checkPohSopWarning(state.employeeGrade, state.pohCity);
      const lumpText = lump.isConfigured
        ? `Grup Tarif: <strong>${escapeHtml(lump.groupLabel)}</strong> — <span class="badge-lump-go">Berangkat: ${formatRp(lump.depart.total)}</span> + <span class="badge-lump-back">Kembali: ${formatRp(lump.return.total)}</span> = <strong>${formatRp(lump.grandTotal)} / siklus</strong>`
        : `Grup Tarif: <strong>${escapeHtml(lump.groupLabel)}</strong> — <span style="color:#B45309;font-weight:700;">Tarif kosong (belum diisi). Klik "💰 Tarif Lumpsum" di atas untuk input manual.</span>`;
      pohHint.innerHTML = `
        <div><strong>${escapeHtml(sim.trvSpec.label)}</strong></div>
        <div style="margin-top:4px;">${lumpText}</div>
        ${warn ? `<div class="bjl-sop-warn">⚠️ ${escapeHtml(warn)}</div>` : ''}
      `;
    }

    // Print Emp Bar
    const printBar = document.getElementById('bjlPrintEmpBar');
    if (printBar) {
      printBar.innerHTML = `
        <div><strong>Nama:</strong> ${escapeHtml(state.employeeName)} (${escapeHtml(state.employeeNik)})</div>
        <div><strong>Dept / Jabatan:</strong> ${escapeHtml(state.employeeDepartment)} / ${escapeHtml(state.employeeRole)}</div>
        <div><strong>Grade / Roster:</strong> ${escapeHtml(state.employeeGrade)} → <strong>${escapeHtml(state.rosterCode)}</strong> (Terkunci • Pola ${escapeHtml(state.workPattern)}${sim.firstOffRefDate ? ' • Acuan OFF: ' + formatDateID(sim.firstOffRefDate, true) : ''})</div>
        <div><strong>POH / Travel:</strong> ${escapeHtml(state.pohCity)} (${escapeHtml(sim.trvSpec.trvCode)} — ${sim.trvSpec.trvDepart} brgkt + ${sim.trvSpec.trvReturn} balik = ${sim.trvSpec.trvDays} hr PP${sim.trvSpec.hasFlightTicket ? ' + Pesawat' : ''})</div>
        <div><strong>Join Date / Masa Kerja:</strong> ${formatDateID(sim.joinDate, true)} (${sim.ctBracket.years}t ${sim.ctBracket.months}b)</div>
        <div><strong>Total Hari X (Site) / COS:</strong> ${sim.totals.totalSiteX} hr (${sim.totals.work} kerja + ${sim.totals.offSite} OFF) • COS: ${sim.totals.cos} hr (Diuangkan: ${sim.totalCashedCpDays} hr)</div>
        <div><strong>Saldo CE / CT:</strong> CE ${sim.totalUsedCE}/${sim.totalEarnedCE} hr (Sisa ${sim.remainingCE}) • CT ${sim.usedCT}/${state.annualLeaveBalance} hr (Sisa ${sim.remainingCT})</div>
        <div><strong>Est. Lumpsum 12 Bln:</strong> ${sim.anyUnconfiguredLumpsum ? 'Tarif Grade Belum Diisi' : formatRp(sim.totalLumpsumAll)}</div>
      `;
    }
  }

  function renderKPIs(sim) {
    const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    const setHtml = (id, v) => { const el = document.getElementById(id); if (el) el.innerHTML = v; };

    set('bjlKpiWorkVal', `${sim.totals.totalSiteX} hr`);
    const sopAlertHtml = sim.overSopCyclesCount > 0
      ? ` <span class="bjl-sop-over-badge kpi-sop-alert">⚠️ SOP &gt;X${MAX_EXTEND_SOP} (${sim.overSopCyclesCount} prd)</span>`
      : '';
    const extraStatusBits = [];
    if (sim.totals.skd > 0) extraStatusBits.push(`S (SKD): ${sim.totals.skd} hr (masuk X)`);
    if (sim.totals.dl > 0) extraStatusBits.push(`DL: ${sim.totals.dl} hr (masuk X)`);
    if (sim.totals.sl > 0) extraStatusBits.push(`SL: ${sim.totals.sl} hr`);
    if (sim.totals.kl + sim.totals.ks > 0) extraStatusBits.push(`KL/KS: ${sim.totals.kl + sim.totals.ks} hr`);
    if (sim.totals.cm > 0) extraStatusBits.push(`CM: ${sim.totals.cm} hr`);
    const extraStatusTxt = extraStatusBits.length ? ` • ${extraStatusBits.join(' • ')}` : '';
    setHtml('bjlKpiWorkSub', `Kerja: ${sim.totals.work} hr (${sim.totals.regularWork} reg + ${sim.totals.extendWork} ext) • OFF Site: ${sim.totals.offSite} hr${extraStatusTxt}${sopAlertHtml}`);

    set('bjlKpiCpVal', sim.totals.cos > 0 ? `${sim.totals.cp} hr + ${sim.totals.cos} COS` : `${sim.totals.cp} hr`);
    const cosSub = sim.totalCosCycles > 0 ? ` • Diuangkan: ${sim.totalCashedCpDays} hr` : '';
    const earlySub = sim.totalEarlyCycles > 0 ? ` • Percepatan: ${sim.totalEarlyCycles} prd` : '';
    set('bjlKpiCpSub', `${sim.visibleCycles.length} siklus • ${sim.rosterSpec.code} (${sim.patternSpec.workDays}:${sim.patternSpec.offDays})${cosSub}${earlySub}`);

    set('bjlKpiTrvVal', `${sim.totals.trv} hr`);
    set('bjlKpiTrvSub', `${sim.trvSpec.trvCode} (${sim.trvSpec.trvDepart}+${sim.trvSpec.trvReturn}=${sim.trvSpec.trvDays} hr PP) • ${sim.trvSpec.hasFlightTicket ? sim.flightCount + 'x Pesawat' : 'Non-Pesawat'}`);

    set('bjlKpiCeVal', `${sim.totalUsedCE} / ${sim.totalEarnedCE} hr`);
    const qCeBit = sim.totalQuarantineDays > 0
      ? ` • KL/KS (${sim.totalQuarantineDays} hr×50%): <strong>+${sim.totalEarnedCEFromQuarantine} CE</strong>`
      : '';
    setHtml('bjlKpiCeSub', `Sisa Saldo CE: <strong>${sim.remainingCE} hr</strong> • Pembagi ${sim.rosterSpec.code}: ${String(sim.rosterSpec.extraLeaveDivisor).replace('.', ',')}${qCeBit}${sopAlertHtml}`);

    set('bjlKpiCtVal', `${sim.usedCT} / ${state.annualLeaveBalance} hr`);
    set('bjlKpiCtSub', `Sisa CT: ${sim.remainingCT} hr (Bracket ${sim.ctBracket.days} hr)`);

    set('bjlKpiLumpVal', sim.anyUnconfiguredLumpsum ? 'Belum Diisi' : formatRp(sim.totalLumpsumAll));
    set('bjlKpiLumpSub', sim.anyUnconfiguredLumpsum
      ? `Isi tarif grade ${state.employeeGrade} di menu Lumpsum`
      : `Berangkat ${formatRp(sim.totalLumpsumDepart)} • Kembali ${formatRp(sim.totalLumpsumReturn)}`);
  }

  function renderMatrix(sim) {
    const table = document.getElementById('bjlMatrixTable');
    if (!table) return;

    const meta = document.getElementById('bjlMatrixMeta');
    if (meta) {
      const offRefTxt = sim.firstOffRefDate ? ` • Acuan OFF: ${formatDateID(sim.firstOffRefDate, true)}` : '';
      meta.textContent = `Grade ${state.employeeGrade} → Roster ${state.rosterCode} (Pola ${state.workPattern}${offRefTxt}) • POH ${state.pohCity} (${sim.trvSpec.trvCode}: ${sim.trvSpec.trvDepart}+${sim.trvSpec.trvReturn}=${sim.trvSpec.trvDays} hr PP) • Total X (Site): ${sim.totals.totalSiteX} hr (${sim.totals.work} kerja + ${sim.totals.offSite} OFF) • Klik tanggal untuk detail / override`;
    }

    const ovCount = Object.keys(state.manualOverrides || {}).length;
    const ovWrap = document.getElementById('bjlOverrideSummaryWrap');
    if (ovWrap) {
      ovWrap.style.display = ovCount > 0 ? 'flex' : 'none';
      const ovTxt = document.getElementById('bjlOverrideCountText');
      if (ovTxt) ovTxt.textContent = `${ovCount} Override`;
    }

    let html = '<thead><tr><th class="col-month">Bulan</th>';
    for (let d = 1; d <= 31; d++) html += `<th>${d}</th>`;
    html += '<th class="col-sum" title="Total Hari di Site X (Hari Kerja + S [SKD] + DL + OFF Site)">X</th><th class="col-sum">CP</th><th class="col-sum" title="Cuti On Site (Mess, bukan X)">COS</th><th class="col-sum">TRV</th><th class="col-sum">CE</th><th class="col-sum">CT</th></tr></thead><tbody>';

    sim.months.forEach(m => {
      html += `<tr><td class="col-month">${escapeHtml(m.label)}</td>`;
      m.cells.forEach(cell => {
        const colSpec = CFG.colors[cell.kind] || CFG.colors.work;
        const classes = ['day-cell', `kind-${cell.kind}`];
        if (cell.iso && cell.iso === state.selectedDateKey) classes.push('selected');
        if (cell.isOverride) classes.push('is-override');
        if (state.showHolidays && cell.holiday) {
          classes.push(cell.holiday.type === 'national' ? 'has-holiday-national' : 'has-holiday-joint');
        }
        const style = `background:${colSpec.bg};color:${colSpec.text};`;
        const title = cell.iso
          ? `${formatDateFullID(cell.date)} — ${cell.code || '-'} | ${cell.detail || ''}${cell.holiday ? ' | Libur: ' + cell.holiday.name : ''}`
          : '';
        html += `<td class="${classes.join(' ')}" style="${style}" ${cell.iso ? `data-iso="${cell.iso}"` : ''} title="${escapeHtml(title)}">${escapeHtml(cell.code || '')}</td>`;
      });
      const xTitle = `Total X (Site): ${m.stats.totalSiteX} hr (${m.stats.work} kerja [${m.stats.regularWork} reg + ${m.stats.extendWork} ext] + ${m.stats.off} OFF)`;
      html += `<td class="col-sum" title="${escapeHtml(xTitle)}">${m.stats.totalSiteX}</td><td class="col-sum">${m.stats.cp}</td><td class="col-sum">${m.stats.cos}</td><td class="col-sum">${m.stats.trv}</td><td class="col-sum">${m.stats.ce}</td><td class="col-sum">${m.stats.ct}</td></tr>`;
    });

    html += `<tr class="total-row"><td class="col-month">TOTAL</td><td colspan="31" style="text-align:right;padding-right:10px;font-weight:600;color:#475569;">12 Bln • ${sim.visibleCycles.length} Periode • Total X (Site): ${sim.totals.totalSiteX} hr (${sim.totals.work} kerja + ${sim.totals.offSite} OFF) • COS Diuangkan: ${sim.totalCashedCpDays} hr • ${sim.totals.holidaysOnWork} Tgl Merah Kerja</td><td class="col-sum">${sim.totals.totalSiteX}</td><td class="col-sum">${sim.totals.cp}</td><td class="col-sum">${sim.totals.cos}</td><td class="col-sum">${sim.totals.trv}</td><td class="col-sum">${sim.totals.ce}</td><td class="col-sum">${sim.totals.ct}</td></tr>`;
    html += '</tbody>';
    table.innerHTML = html;

    table.querySelectorAll('td.day-cell[data-iso]').forEach(td => {
      td.addEventListener('click', () => {
        state.selectedDateKey = td.dataset.iso;
        renderMatrix(sim);
        renderInspector(sim);
      });
    });
  }

  function renderInspector(sim) {
    const bar = document.getElementById('bjlInspectorBar');
    if (!bar) return;

    const iso = state.selectedDateKey;
    if (!iso) {
      bar.innerHTML = `
        <div class="inspector-main">
          <strong>Inspektor Tanggal &amp; 19 Kode Status BJL (v3.3.5):</strong> Klik tanggal mana saja di matriks (termasuk slot <strong>CP</strong> &amp; <strong>TRV</strong>) untuk override 19 kode resmi: <strong>S (SKD)</strong> &amp; <strong>DL</strong> tetap terhitung bekerja di dalam <strong>X</strong>; <strong>DL</strong> di tengah <strong>CP</strong> menggeser sisa CP (<code>CP1 CP2 DL1 DL2 CP3 CP4</code>); <strong>TRV</strong> bisa diubah manual (<code>CP14 DL1</code> / <code>CP14 TT1</code>); 18 kode bernomor otomatis (<code>1, 2, dst.</code>, kecuali <code>OFF</code>).
        </div>
      `;
      return;
    }

    const dt = parseISODate(iso);
    const cell = sim.dayMap.get(iso) || { kind: 'preStart', code: '-', detail: 'Di luar rentang roster aktif', holiday: getHoliday(iso) };
    const colSpec = CFG.colors[cell.kind] || CFG.colors.work;
    const ov = state.manualOverrides[iso] || null;

    const groups = Array.isArray(CFG.overrideGroups) && CFG.overrideGroups.length
      ? CFG.overrideGroups
      : [{ id: 'all', label: 'Override', hint: '' }];

    const groupedHtml = groups.map(grp => {
      const items = Object.entries(CFG.overrideTypes || {}).filter(([, sp]) => grp.id === 'all' || sp.group === grp.id);
      if (!items.length) return '';
      const chips = items.map(([key, sp]) => {
        const cSpec = CFG.colors[key] || { bg: '#F1F5F9', text: '#0F172A', border: '#CBD5E1' };
        const isAct = ov && ov.type === key;
        return `
          <button type="button" class="override-chip ${isAct ? 'active' : ''}" data-ov-type="${key}" title="${escapeHtml(sp.label)}">
            <span class="ov-dot" style="background:${cSpec.bg};border-color:${cSpec.border};"></span>
            <strong>${escapeHtml(sp.code)}</strong>
            <span class="ov-short">${escapeHtml(sp.shortLabel || sp.label)}</span>
          </button>
        `;
      }).join('');
      return `
        <div class="override-group-row">
          <div class="override-group-label" title="${escapeHtml(grp.hint || '')}">${escapeHtml(grp.label)}</div>
          <div class="override-group-chips">${chips}</div>
        </div>
      `;
    }).join('');

    bar.innerHTML = `
      <div class="inspector-main">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <span class="inspector-badge" style="background:${colSpec.bg};color:${colSpec.text};border:1px solid ${colSpec.border};">${escapeHtml(cell.code || '—')}</span>
          <strong>${escapeHtml(formatDateFullID(dt))}</strong>
          ${cell.cycle ? `<span class="badge-custom">Siklus ${cell.cycle}</span>` : ''}
        </div>
        <div style="margin-top:4px;color:#334155;">${escapeHtml(cell.detail || '-')}</div>
        ${cell.holiday ? `<div class="inspector-holiday-banner ${cell.holiday.type}">${cell.holiday.type === 'national' ? '🔴 Libur Nasional:' : '🟠 Cuti Bersama:'} ${escapeHtml(cell.holiday.name)}</div>` : ''}
      </div>
      <div class="inspector-override-panel inspector-override-panel-v33">
        <div class="override-controls-top">
          <label class="ov-days-label" title="Terapkan kode status ke N hari berturut-turut mulai tanggal terpilih (berguna untuk blok SL, SL+CP, KL, KS)">
            Terapkan
            <input type="number" id="bjlInspectorOvDays" min="1" max="120" value="1" class="ov-days-input" />
            hari berturut-turut
          </label>
          <input type="text" class="override-note-input" id="bjlInspectorOvNote" placeholder="Catatan override (misal: Rujukan RS Ternate, Karantina Labuha...)" value="${escapeHtml(ov ? ov.note : '')}" />
          ${ov ? `<button type="button" class="override-chip ov-clear-btn" data-ov-clear="1">✕ Hapus Tgl Ini</button>` : ''}
          ${ov ? `<button type="button" class="override-chip ov-clear-btn" data-ov-clear-block="1" title="Hapus seluruh blok tanggal berturut-turut dengan kode ${escapeHtml(ov.type)}">✕ Hapus Blok</button>` : ''}
        </div>
        <div class="override-groups-wrap">
          ${groupedHtml}
        </div>
      </div>
    `;

    bar.querySelectorAll('[data-ov-type]').forEach(btn => {
      btn.addEventListener('click', () => {
        const type = btn.dataset.ovType;
        const noteEl = document.getElementById('bjlInspectorOvNote');
        const daysEl = document.getElementById('bjlInspectorOvDays');
        const daysCount = clampInt(daysEl ? daysEl.value : 1, 1, 120, 1);
        const note = noteEl ? noteEl.value.trim() : '';
        for (let i = 0; i < daysCount; i++) {
          const dIso = toISODate(addDays(dt, i));
          state.manualOverrides[dIso] = { type, note };
        }
        saveAndRender();
        if (daysCount > 1) {
          const sp = CFG.overrideTypes[type];
          showToast(`Kode ${sp ? sp.code : type} diterapkan selama ${daysCount} hari berturut-turut mulai ${formatDateID(dt, true)}.`);
        }
      });
    });

    bar.querySelector('[data-ov-clear]')?.addEventListener('click', () => {
      delete state.manualOverrides[iso];
      saveAndRender();
    });

    bar.querySelector('[data-ov-clear-block]')?.addEventListener('click', () => {
      if (!ov) return;
      const targetType = ov.type;
      let removed = 0;
      // Walk backward
      let cur = new Date(dt.getTime());
      while (state.manualOverrides[toISODate(cur)]?.type === targetType) {
        delete state.manualOverrides[toISODate(cur)];
        removed++;
        cur = addDays(cur, -1);
      }
      // Walk forward
      cur = addDays(dt, 1);
      while (state.manualOverrides[toISODate(cur)]?.type === targetType) {
        delete state.manualOverrides[toISODate(cur)];
        removed++;
        cur = addDays(cur, 1);
      }
      saveAndRender();
      showToast(`${removed} hari override berturut-turut telah dihapus.`);
    });

    document.getElementById('bjlInspectorOvNote')?.addEventListener('change', (e) => {
      if (state.manualOverrides[iso]) {
        state.manualOverrides[iso].note = e.target.value.trim();
        saveState();
      }
    });
  }

  function renderCyclesTable(sim) {
    const tbody = document.getElementById('bjlCyclesTbody');
    if (!tbody) return;

    if (!sim.visibleCycles.length) {
      tbody.innerHTML = `<tr><td colspan="12" style="text-align:center;color:#64748B;padding:18px;">Belum ada periode cuti yang berangkat pada rentang 12 bulan aktif.</td></tr>`;
      return;
    }

    tbody.innerHTML = sim.visibleCycles.map(cyc => {
      const l = cyc.lumpsum;
      let depDetail = '';
      let retDetail = '';
      if (cyc.cosEnabled) {
        depDetail = `<div class="lump-box lump-cos"><strong>Rp 0 (COS)</strong><span>Tidak berangkat ke POH</span></div>`;
        retDetail = `<div class="lump-box lump-cos"><strong>Diuangkan ${cyc.cashedCpDays} hr</strong><span>Sisa CP dari ${cyc.effectiveCpDays} hr</span></div>`;
      } else {
        depDetail = l.isConfigured
          ? `<div class="lump-box lump-go"><strong>${formatRp(l.depart.total)}</strong><span>Site–Tte: ${formatRp(l.depart.leg1)} • Tte–POH: ${formatRp(l.depart.leg2)}</span></div>`
          : `<div class="lump-box lump-empty"><strong>Kosong (${escapeHtml(state.employeeGrade)})</strong><span>Input via menu Tarif Lumpsum</span></div>`;
        retDetail = l.isConfigured
          ? `<div class="lump-box lump-back"><strong>${formatRp(l.return.total)}</strong><span>POH–Tte: ${formatRp(l.return.leg1)} • Tte–Site: ${formatRp(l.return.leg2)}</span></div>`
          : `<div class="lump-box lump-empty"><strong>Kosong (${escapeHtml(state.employeeGrade)})</strong><span>Input via menu Tarif Lumpsum</span></div>`;
      }

      const holHtml = cyc.holidaysInLeave.length
        ? `<div class="badge-holiday-hit">🎉 ${cyc.holidaysInLeave.length} Tgl Merah: ${escapeHtml(cyc.holidaysInLeave.slice(0, 2).map(h => h.name).join(', '))}${cyc.holidaysInLeave.length > 2 ? '…' : ''}</div>`
        : '';

      const sopBadge = cyc.isExtendOverSop
        ? `<div class="bjl-sop-over-badge" title="Extend melebihi batas SOP X${MAX_EXTEND_SOP} (+${cyc.overSopExtendDays} hr ditandai merah gelap di matriks)">⚠️ Melebihi SOP X${MAX_EXTEND_SOP} (+${cyc.overSopExtendDays} hr)</div>`
        : '';

      const resetBadge = cyc.resetCount > 0
        ? `<div class="bjl-reset-badge">↻ ${cyc.resetCount}× Reset X1 (CM)</div>`
        : '';

      const slOnSiteBadge = cyc.onSiteSlDays > 0
        ? `<div class="bjl-sl-badge">🏥 SL On-Site: ${cyc.onSiteSlDays} hr (X jeda)</div>`
        : '';

      const klKsBadge = cyc.quarantineDays > 0
        ? `<div class="bjl-klks-badge">🧪 Karantina: KL ${cyc.klDays} + KS ${cyc.ksDays} hr (50% → +${cyc.earnedCEFromQuarantine} CE)</div>`
        : '';

      const slPostBadge = cyc.postLeaveSlDays > 0
        ? `<div class="bjl-sl-post-badge">🏥 SL Pasca-CP: ${cyc.postLeaveSlDays} hr (SL1–SL${cyc.postLeaveSlDays}) → Reset X1</div>`
        : '';

      const slEarlyBadge = cyc.slEarlyTriggered
        ? `<div class="bjl-sl-early-badge">🚑 SL+CP H-${cyc.earlyLeaveDays} (Sekalian Cuti)</div>`
        : '';

      const cpDlShiftBadge = cyc.cpDlShiftDays > 0
        ? `<div class="bjl-early-badge">📋 DL saat CP: +${cyc.cpDlShiftDays} hr (CP bergeser)</div>`
        : '';

      const cosBadge = cyc.cosEnabled
        ? `<div class="bjl-cos-badge">🏕️ COS ${cyc.cosDays} hr • Diuangkan ${cyc.cashedCpDays} hr</div>`
        : '';

      const earlyBadge = cyc.earlyLeaveDays > 0
        ? `<div class="bjl-early-badge">⚡ Percepatan H-${cyc.earlyLeaveDays} → X${cyc.effectiveSiteTarget} (−${cyc.earlyDeductionDays} hr CP)</div>`
        : '';

      const ticketPill = cyc.cosEnabled
        ? `<span class="pill pill-cos">🏕️ COS (Di Site, Tanpa TRV)</span>`
        : (cyc.trvZone.hasFlightTicket
            ? `<span class="pill pill-company">✈️ Tiket Pesawat PP</span>`
            : `<span class="pill pill-local">⛴️ Non-Pesawat</span>`);

      const siteFormulaTxt = cyc.extendDays > 0
        ? `${cyc.baseTarget} + ${cyc.extendDays} ext (X1–X${cyc.extendDays} gelap)`
        : (cyc.earlyLeaveDays > 0
            ? `${cyc.baseTarget} − ${cyc.earlyLeaveDays} H-percepatan = ${cyc.effectiveSiteTarget}`
            : `${cyc.baseTarget}`);

      const totalXLine = cyc.extendWorkDays > 0
        ? `Total X (Site): <strong>${cyc.totalSiteX} hr</strong> (${cyc.physicalWorkDays} kerja [${cyc.regularWorkDays} reg + ${cyc.extendWorkDays} ext] + ${cyc.siteOffDays} OFF)`
        : `Total X (Site): <strong>${cyc.totalSiteX} hr</strong> (${cyc.physicalWorkDays} kerja + ${cyc.siteOffDays} OFF)`;

      const trvSummaryTxt = cyc.cosEnabled
        ? `TRV: <strong>0 hr</strong> (COS di mess)`
        : `${escapeHtml(cyc.trvZone.trvCode)}: <strong>${cyc.trvTotalDays} hr</strong> (${cyc.trvDepartDays} brgkt + ${cyc.trvReturnDays} balik)`;

      const cpMetaHtml = cyc.earlyLeaveDays > 0
        ? `<div class="tc-flow-meta" style="color:#9A3412;">CP Efektif: <strong>${cyc.effectiveCpDays} hr</strong> (${cyc.baseCpDays} − ${cyc.earlyDeductionDays} hr • ${cyc.earlyLeaveDays}÷${String(cyc.rosterDivisor).replace('.', ',')}=${cyc.earlyDeductionRaw.toFixed(2)})</div>`
        : `<div class="tc-flow-meta">${trvSummaryTxt}</div>`;

      return `
        <tr class="${cyc.isLocked ? 'cycle-locked' : ''}${cyc.isExtendOverSop ? ' cycle-over-sop' : ''}${cyc.cosEnabled ? ' cycle-cos-row' : ''}">
          <td>
            <strong>Periode ${cyc.cycle}</strong>
            <div class="tc-flow-meta">${escapeHtml(cyc.rosterCode)} • Pola ${escapeHtml(cyc.workPattern)}</div>
            <button type="button" class="btn-lock ${cyc.isLocked ? 'locked' : ''}" data-bjl-lock="${cyc.cycle}">
              ${cyc.isLocked ? '🔒 Terkunci' : '🔓 Kunci'}
            </button>
          </td>
          <td>
            <div>${formatDateID(cyc.siteStart, true)} – ${formatDateID(cyc.siteEnd, true)}</div>
            <div class="tc-flow-meta">Kalender Site: ${siteFormulaTxt} hr</div>
            <div class="tc-flow-meta">${totalXLine}</div>
            ${resetBadge}
            ${slOnSiteBadge}
            ${klKsBadge}
          </td>
          <td>
            <strong>${CFG.labels.dayNamesShort[cyc.departDate.getDay()]}, ${formatDateID(cyc.departDate, true)}</strong>
            <div class="tc-flow-meta">${cyc.cosEnabled ? 'Akhir COS:' : 'Akhir Cuti:'} ${formatDateID(cyc.leaveEndDate, true)}</div>
            <div class="tc-flow-meta">Masuk Site (X1): <strong>${formatDateID(cyc.returnSiteDate, true)}</strong></div>
            ${slEarlyBadge}
            ${cpDlShiftBadge}
            ${slPostBadge}
            ${cosBadge}
            ${holHtml}
          </td>
          <td>
            <div class="ct-stepper">
              <button type="button" data-bjl-ext-dec="${cyc.cycle}" ${cyc.isLocked || cyc.earlyLeaveDays > 0 ? 'disabled' : ''}>−</button>
              <input type="number" min="0" max="${MAX_EXTEND_INPUT}" value="${cyc.extendDays}" data-bjl-ext-in="${cyc.cycle}" ${cyc.isLocked || cyc.earlyLeaveDays > 0 ? 'disabled' : ''} />
              <button type="button" data-bjl-ext-inc="${cyc.cycle}" ${cyc.isLocked || cyc.earlyLeaveDays > 0 ? 'disabled' : ''}>+</button>
            </div>
            <div class="tc-flow-meta">Hak CE: <strong>+${cyc.earnedCE} hr</strong> (${cyc.extendDays}÷${String(cyc.rosterDivisor).replace('.', ',')}=${cyc.ceRaw.toFixed(2)}${cyc.quarantineDays > 0 ? ` • KL/KS +${cyc.earnedCEFromQuarantine} hr` : ''})</div>
            ${sopBadge}
          </td>
          <td>
            <div class="ct-stepper">
              <button type="button" data-bjl-early-dec="${cyc.cycle}" ${cyc.isLocked || cyc.extendDays > 0 ? 'disabled' : ''}>−</button>
              <input type="number" min="0" max="${MAX_EARLY_LEAVE}" value="${cyc.earlyLeaveDays}" data-bjl-early-in="${cyc.cycle}" ${cyc.isLocked || cyc.extendDays > 0 ? 'disabled' : ''} />
              <button type="button" data-bjl-early-inc="${cyc.cycle}" ${cyc.isLocked || cyc.extendDays > 0 ? 'disabled' : ''}>+</button>
            </div>
            <div class="tc-flow-meta">Maks H-${MAX_EARLY_LEAVE} • Potong CP: <strong>${cyc.earlyDeductionDays > 0 ? '−' + cyc.earlyDeductionDays + ' hr' : '0 hr'}</strong></div>
            ${earlyBadge}
          </td>
          <td>
            <div class="ct-stepper">
              <button type="button" data-bjl-ce-dec="${cyc.cycle}" ${cyc.isLocked || cyc.cosEnabled || cyc.ceDays <= 0 ? 'disabled' : ''}>−</button>
              <input type="number" min="0" max="${cyc.ceAvailable}" value="${cyc.ceDays}" data-bjl-ce-in="${cyc.cycle}" ${cyc.isLocked || cyc.cosEnabled ? 'disabled' : ''} />
              <button type="button" data-bjl-ce-inc="${cyc.cycle}" ${cyc.isLocked || cyc.cosEnabled || cyc.ceDays >= cyc.ceAvailable ? 'disabled' : ''}>+</button>
            </div>
            <div class="tc-flow-meta">Saldo: <strong>${cyc.ceAvailable} hr</strong> • Sisa: <strong>${cyc.ceBalanceAfter} hr</strong></div>
          </td>
          <td>
            <div class="ct-stepper">
              <button type="button" data-bjl-cp-dec="${cyc.cycle}" ${cyc.isLocked ? 'disabled' : ''}>−</button>
              <input type="number" min="1" max="30" value="${cyc.baseCpDays}" data-bjl-cp-in="${cyc.cycle}" ${cyc.isLocked ? 'disabled' : ''} />
              <button type="button" data-bjl-cp-inc="${cyc.cycle}" ${cyc.isLocked ? 'disabled' : ''}>+</button>
            </div>
            ${cpMetaHtml}
            ${cyc.earlyLeaveDays > 0 ? `<div class="tc-flow-meta">${trvSummaryTxt}</div>` : ''}
          </td>
          <td>
            <label class="cos-toggle-label">
              <input type="checkbox" data-bjl-cos-toggle="${cyc.cycle}" ${cyc.cosEnabled ? 'checked' : ''} ${cyc.isLocked ? 'disabled' : ''} />
              <span>Aktifkan COS</span>
            </label>
            ${cyc.cosEnabled ? `
              <div class="ct-stepper" style="margin-top:4px;">
                <button type="button" data-bjl-cos-dec="${cyc.cycle}" ${cyc.isLocked || cyc.cosDays <= 1 ? 'disabled' : ''}>−</button>
                <input type="number" min="1" max="${cyc.effectiveCpDays}" value="${cyc.cosDays}" data-bjl-cos-in="${cyc.cycle}" ${cyc.isLocked ? 'disabled' : ''} />
                <button type="button" data-bjl-cos-inc="${cyc.cycle}" ${cyc.isLocked || cyc.cosDays >= cyc.effectiveCpDays ? 'disabled' : ''}>+</button>
              </div>
              <div class="tc-flow-meta">Mess: <strong>${cyc.cosDays} hr</strong> • Diuangkan: <strong>${cyc.cashedCpDays} hr</strong></div>
            ` : `<div class="tc-flow-meta">Nonaktif (Cuti normal ke POH)</div>`}
          </td>
          <td>
            <div class="ct-stepper">
              <button type="button" data-bjl-ct-dec="${cyc.cycle}" ${cyc.isLocked || cyc.cosEnabled ? 'disabled' : ''}>−</button>
              <input type="number" min="0" max="30" value="${cyc.ctDays}" data-bjl-ct-in="${cyc.cycle}" ${cyc.isLocked || cyc.cosEnabled ? 'disabled' : ''} />
              <button type="button" data-bjl-ct-inc="${cyc.cycle}" ${cyc.isLocked || cyc.cosEnabled ? 'disabled' : ''}>+</button>
            </div>
            <div class="tc-flow-meta">${cyc.cosEnabled ? 'Istirahat COS: <strong>' + cyc.cosDays + ' hr</strong>' : 'Di luar site: <strong>' + cyc.totalAwayDays + ' hr</strong>'}</div>
          </td>
          <td>
            ${ticketPill}
            <div class="poh-route-meta">${escapeHtml(cyc.pohCity)} (${escapeHtml(cyc.trvZone.shortLabel)})</div>
          </td>
          <td>${depDetail}</td>
          <td>
            ${retDetail}
            ${!cyc.cosEnabled && l.isConfigured ? `<div class="tc-flow-meta" style="text-align:right;font-weight:700;color:#0F172A;">PP: ${formatRp(l.grandTotal)}</div>` : ''}
          </td>
        </tr>
      `;
    }).join('');

    // Grand total row
    tbody.innerHTML += `
      <tr class="total-row">
        <td colspan="10" style="text-align:right;font-weight:700;">TOTAL ESTIMASI LUMPSUM (${sim.visibleCycles.length} PERIODE • TOTAL X (SITE): ${sim.totals.totalSiteX} HR [${sim.totals.work} KERJA + ${sim.totals.offSite} OFF] • CE: ${sim.totalUsedCE}/${sim.totalEarnedCE} HR • COS DIUANGKAN: ${sim.totalCashedCpDays} HR):</td>
        <td><strong style="color:#065F46;">${sim.anyUnconfiguredLumpsum ? 'Sebagian Kosong' : formatRp(sim.totalLumpsumDepart)}</strong></td>
        <td>
          <strong style="color:#9A3412;">${sim.anyUnconfiguredLumpsum ? 'Sebagian Kosong' : formatRp(sim.totalLumpsumReturn)}</strong>
          <div style="font-size:11px;font-weight:800;color:#0F172A;">Total PP: ${sim.anyUnconfiguredLumpsum ? 'Belum Lengkap' : formatRp(sim.totalLumpsumAll)}</div>
        </td>
      </tr>
    `;

    // Bind lock buttons
    tbody.querySelectorAll('[data-bjl-lock]').forEach(btn => {
      btn.addEventListener('click', () => {
        const c = Number(btn.dataset.bjlLock);
        const cyc = sim.cycles.find(x => x.cycle === c);
        if (!cyc) return;
        if (state.lockedCycles[c]) {
          delete state.lockedCycles[c];
          showToast(`Kunci Periode ${c} dibuka.`);
        } else {
          state.lockedCycles[c] = {
            extendDays: cyc.extendDays,
            earlyLeaveDays: cyc.earlyLeaveDays,
            cosEnabled: cyc.cosEnabled,
            cosDays: cyc.cosDays,
            ceDays: cyc.ceDays,
            cpDays: cyc.baseCpDays,
            ctDays: cyc.ctDays,
            rosterCode: cyc.rosterCode,
            workPattern: cyc.workPattern,
            pohCity: cyc.pohCity
          };
          showToast(`Periode ${c} dikunci (History Lock aktif).`);
        }
        saveAndRender();
      });
    });

    // Bind COS toggles
    tbody.querySelectorAll('[data-bjl-cos-toggle]').forEach(chk => {
      chk.addEventListener('change', () => {
        const c = Number(chk.dataset.bjlCosToggle);
        state.cycleCosEnabled[c] = chk.checked;
        if (chk.checked && (!state.cycleCosDays[c] || state.cycleCosDays[c] < 1)) {
          state.cycleCosDays[c] = 1;
        }
        saveAndRender();
      });
    });

    const bindStepper = (prefix, mapObj, minV, maxVOrFn, fallbackFn, onSet) => {
      const getMax = (c) => typeof maxVOrFn === 'function' ? maxVOrFn(c) : maxVOrFn;
      const cap = prefix.charAt(0).toUpperCase() + prefix.slice(1);
      tbody.querySelectorAll(`[data-bjl-${prefix}-dec]`).forEach(btn => {
        btn.addEventListener('click', () => {
          const c = Number(btn.dataset[`bjl${cap}Dec`]);
          const cur = mapObj[c] ?? fallbackFn(c);
          const next = Math.max(minV, cur - 1);
          mapObj[c] = next;
          if (onSet) onSet(c, next);
          saveAndRender();
        });
      });
      tbody.querySelectorAll(`[data-bjl-${prefix}-inc]`).forEach(btn => {
        btn.addEventListener('click', () => {
          const c = Number(btn.dataset[`bjl${cap}Inc`]);
          const cur = mapObj[c] ?? fallbackFn(c);
          const next = Math.min(getMax(c), cur + 1);
          mapObj[c] = next;
          if (onSet) onSet(c, next);
          saveAndRender();
        });
      });
      tbody.querySelectorAll(`[data-bjl-${prefix}-in]`).forEach(inp => {
        inp.addEventListener('change', () => {
          const c = Number(inp.dataset[`bjl${cap}In`]);
          const next = clampInt(inp.value, minV, getMax(c), fallbackFn(c));
          mapObj[c] = next;
          if (onSet) onSet(c, next);
          saveAndRender();
        });
      });
    };

    bindStepper('ext', state.cycleExtends, 0, MAX_EXTEND_INPUT, () => 0, (c, v) => {
      if (v > 0) state.cycleEarlyLeaves[c] = 0;
    });
    bindStepper('early', state.cycleEarlyLeaves, 0, MAX_EARLY_LEAVE, () => 0, (c, v) => {
      if (v > 0) state.cycleExtends[c] = 0;
    });
    bindStepper('ce', state.ceAllocations, 0, (c) => {
      const cyc = sim.cycles.find(x => x.cycle === c);
      return cyc ? cyc.ceAvailable : 0;
    }, () => 0);
    bindStepper('cp', state.cyclePeriodicDays, 1, 30, () => state.defaultPeriodicDays);
    bindStepper('cos', state.cycleCosDays, 1, (c) => {
      const cyc = sim.cycles.find(x => x.cycle === c);
      return cyc ? cyc.effectiveCpDays : 14;
    }, () => 1);
    bindStepper('ct', state.ctAllocations, 0, 30, () => 0);
  }

  // ---------- SCENARIO & SHARE LINK ----------
  function getSavedScenarios() {
    try { return JSON.parse(localStorage.getItem(SCENARIOS_KEY) || '[]'); } catch (_) { return []; }
  }
  function setSavedScenarios(list) {
    try { localStorage.setItem(SCENARIOS_KEY, JSON.stringify(list)); } catch (_) {}
  }

  function applyImportedPayload(p) {
    if (!p || typeof p !== 'object') return false;
    const def = createDefaultState();
    Object.keys(def).forEach(k => {
      if (p[k] !== undefined) state[k] = p[k];
    });
    // Sinkronkan roster dari Grade
    state.rosterCode = getRosterForGrade(state.employeeGrade);
    if (p.customLumpsum && typeof p.customLumpsum === 'object') {
      saveCustomLumpsumStore(p.customLumpsum);
    }
    return true;
  }

  function encodeShareHash() {
    const payload = { ...state, customLumpsum: getCustomLumpsumStore() };
    const b64 = btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
    return '#bjl=' + b64;
  }

  function loadFromHash() {
    try {
      const h = window.location.hash || '';
      if (!h.startsWith('#bjl=')) return false;
      const json = decodeURIComponent(escape(atob(h.slice(5))));
      return applyImportedPayload(JSON.parse(json));
    } catch (_) {
      return false;
    }
  }

  function copyShareLink() {
    const url = window.location.origin + window.location.pathname + encodeShareHash();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(() => showToast('Link simulasi BJL disalin ke clipboard!'))
        .catch(() => fallbackCopy(url));
    } else {
      fallbackCopy(url);
    }
  }

  function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); showToast('Link simulasi BJL disalin!'); } catch (_) {}
    ta.remove();
  }

  function renderScenarioModalList() {
    const listEl = document.getElementById('bjlScenarioList');
    if (!listEl) return;
    const list = getSavedScenarios();
    if (!list.length) {
      listEl.innerHTML = `<div style="font-size:12px;color:#64748B;padding:10px;text-align:center;">Belum ada skenario BJL tersimpan.</div>`;
      return;
    }
    listEl.innerHTML = list.map((item, idx) => `
      <div class="scenario-item">
        <div>
          <div class="scenario-item-title">${escapeHtml(item.name)}</div>
          <div class="scenario-item-meta">${escapeHtml(item.meta)}</div>
        </div>
        <div style="display:flex;gap:6px;">
          <button type="button" class="btn btn-soft" data-bjl-load-sc="${idx}" style="padding:4px 9px;font-size:11.5px;">Muat</button>
          <button type="button" class="btn btn-ghost" data-bjl-del-sc="${idx}" style="padding:4px 8px;font-size:11.5px;color:#B91C1C;">Hapus</button>
        </div>
      </div>
    `).join('');

    listEl.querySelectorAll('[data-bjl-load-sc]').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.bjlLoadSc);
        if (list[idx] && applyImportedPayload(list[idx].data)) {
          saveAndRender();
          document.getElementById('bjlScenarioModal')?.classList.remove('open');
          showToast(`Skenario BJL "${list[idx].name}" dimuat.`);
        }
      });
    });

    listEl.querySelectorAll('[data-bjl-del-sc]').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.bjlDelSc);
        list.splice(idx, 1);
        setSavedScenarios(list);
        renderScenarioModalList();
      });
    });
  }

  function exportScenarioJson() {
    const payload = {
      company: 'BJL',
      version: CFG.app.version,
      exportedAt: new Date().toISOString(),
      state,
      customLumpsum: getCustomLumpsumStore()
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const safeName = (state.employeeName || 'Karyawan').replace(/[^a-zA-Z0-9_-]+/g, '_');
    triggerDownload(blob, `BJL_Skenario_${safeName}_${toISODate(new Date())}.json`);
    showToast('File skenario JSON BJL berhasil diunduh.');
  }

  // ---------- EXCEL EXPORT (4 SHEETS VIA EXCELJS) ----------
  async function exportToExcel() {
    const sim = lastSim;
    if (!sim) return;
    if (!window.ExcelJS) {
      showToast('ExcelJS belum termuat (cek koneksi internet).');
      return;
    }

    try {
      const wb = new window.ExcelJS.Workbook();
      wb.creator = CFG.app.title;
      const hexToArgb = (hex) => 'FF' + String(hex || '#FFFFFF').replace('#', '').toUpperCase();

      // SHEET 1: MATRIKS BJL (38 kolom: A..AL)
      const ws = wb.addWorksheet('Matriks Timesheet BJL', { views: [{ state: 'frozen', xSplit: 1, ySplit: 5 }] });
      ws.mergeCells('A1:AL1');
      ws.getCell('A1').value = `${CFG.app.companyName} — ${CFG.app.title} (v${CFG.app.version})`;
      ws.getCell('A1').font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FFFFFFFF' } };
      ws.getCell('A1').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A5F' } };
      ws.getCell('A1').alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
      ws.getRow(1).height = 28;

      ws.mergeCells('A2:AL2');
      ws.getCell('A2').value = `Nama: ${state.employeeName} | NIK: ${state.employeeNik} | Dept/Jabatan: ${state.employeeDepartment} / ${state.employeeRole} | Grade: ${state.employeeGrade} → Roster: ${state.rosterCode} (Terkunci, Pola ${state.workPattern})`;
      ws.getCell('A2').font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF334155' } };
      ws.getCell('A2').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
      ws.getRow(2).height = 20;

      ws.mergeCells('A3:AL3');
      ws.getCell('A3').value = `POH: ${state.pohCity} (${sim.trvSpec.trvCode} — ${sim.trvSpec.trvDepart}+${sim.trvSpec.trvReturn}=${sim.trvSpec.trvDays} hr PP, ${sim.trvSpec.hasFlightTicket ? 'Tiket Pesawat' : 'Non-Pesawat'}) | Total X (Site): ${sim.totals.totalSiteX} hr (${sim.totals.work} kerja + ${sim.totals.offSite} OFF) | COS Diuangkan: ${sim.totalCashedCpDays} hr | Saldo CE: ${sim.totalUsedCE}/${sim.totalEarnedCE} hr (Sisa ${sim.remainingCE} hr)`;
      ws.getCell('A3').font = { name: 'Calibri', size: 9.5, color: { argb: 'FF475569' } };
      ws.getRow(3).height = 18;
      ws.getRow(4).height = 6;

      const hdr = ['Bulan', ...Array.from({ length: 31 }, (_, i) => i + 1), 'X', 'CP', 'COS', 'TRV', 'CE', 'CT'];
      const hdrRow = ws.getRow(5);
      hdrRow.values = hdr;
      hdrRow.height = 22;
      hdrRow.eachCell(cell => {
        cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0F172A' } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
      });

      sim.months.forEach((mRow, idx) => {
        const row = ws.getRow(6 + idx);
        row.height = 21;
        row.getCell(1).value = mRow.label;
        row.getCell(1).font = { name: 'Calibri', size: 10, bold: true };
        row.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };

        mRow.cells.forEach((cellData, dIdx) => {
          const ec = row.getCell(2 + dIdx);
          ec.value = cellData.code || '';
          const colSpec = CFG.colors[cellData.kind] || CFG.colors.work;
          ec.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: hexToArgb(colSpec.bg) } };
          ec.font = { name: 'Calibri', size: 9, bold: cellData.kind !== 'work', color: { argb: hexToArgb(colSpec.text) } };
          ec.alignment = { vertical: 'middle', horizontal: 'center' };
          const isNat = state.showHolidays && cellData.holiday && cellData.holiday.type === 'national';
          ec.border = {
            top: { style: isNat ? 'medium' : 'thin', color: { argb: isNat ? 'FFDC2626' : 'FFE2E8F0' } },
            bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
            left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
            right: { style: 'thin', color: { argb: 'FFE2E8F0' } }
          };
        });

        [mRow.stats.totalSiteX, mRow.stats.cp, mRow.stats.cos, mRow.stats.trv, mRow.stats.ce, mRow.stats.ct].forEach((val, sIdx) => {
          const sc = row.getCell(33 + sIdx);
          sc.value = val;
          sc.font = { name: 'Calibri', size: 10, bold: true };
          sc.alignment = { vertical: 'middle', horizontal: 'center' };
        });
      });

      const totIdx = 6 + sim.months.length;
      const totRow = ws.getRow(totIdx);
      totRow.height = 23;
      totRow.getCell(1).value = 'TOTAL';
      ws.mergeCells(totIdx, 2, totIdx, 32);
      totRow.getCell(2).value = `12 Bulan (${sim.visibleCycles.length} Periode • Total X (Site): ${sim.totals.totalSiteX} hr [${sim.totals.work} kerja + ${sim.totals.offSite} OFF] • COS Diuangkan: ${sim.totalCashedCpDays} hr)`;
      totRow.getCell(33).value = { formula: `SUM(AG6:AG${totIdx - 1})`, result: sim.totals.totalSiteX };
      totRow.getCell(34).value = { formula: `SUM(AH6:AH${totIdx - 1})`, result: sim.totals.cp };
      totRow.getCell(35).value = { formula: `SUM(AI6:AI${totIdx - 1})`, result: sim.totals.cos };
      totRow.getCell(36).value = { formula: `SUM(AJ6:AJ${totIdx - 1})`, result: sim.totals.trv };
      totRow.getCell(37).value = { formula: `SUM(AK6:AK${totIdx - 1})`, result: sim.totals.ce };
      totRow.getCell(38).value = { formula: `SUM(AL6:AL${totIdx - 1})`, result: sim.totals.ct };
      for (let col = 1; col <= 38; col++) {
        const c = totRow.getCell(col);
        c.font = { name: 'Calibri', size: 10, bold: true };
        c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
        c.alignment = { vertical: 'middle', horizontal: col === 2 ? 'right' : 'center' };
      }

      ws.getColumn(1).width = 13;
      for (let col = 2; col <= 32; col++) ws.getColumn(col).width = 6.0;
      for (let col = 33; col <= 38; col++) ws.getColumn(col).width = 6.2;

      // SHEET 2: RINGKASAN PERIODE & LUMPSUM
      const ws2 = wb.addWorksheet('Ringkasan Periode & Lumpsum');
      ws2.columns = [
        { header: 'Periode', key: 'periode', width: 12 },
        { header: 'Status', key: 'status', width: 11 },
        { header: 'Roster / Pola', key: 'roster', width: 15 },
        { header: 'Kerja di Site', key: 'site', width: 25 },
        { header: 'Total Hari X', key: 'totX', width: 13 },
        { header: 'Extend (Hr)', key: 'ext', width: 11 },
        { header: 'Status SOP Extend', key: 'sop', width: 19 },
        { header: 'Percepatan (H-)', key: 'early', width: 14 },
        { header: 'Potong CP (Hr)', key: 'earlyDed', width: 14 },
        { header: 'KL/KS (Hr)', key: 'klks', width: 11 },
        { header: 'CE Karantina', key: 'qCe', width: 13 },
        { header: 'SL (Hr)', key: 'sl', width: 9 },
        { header: 'Hak CE Total (+)', key: 'earnedCe', width: 15 },
        { header: 'Ambil CE', key: 'ce', width: 10 },
        { header: 'Sisa CE', key: 'remCe', width: 10 },
        { header: 'Berangkat / COS', key: 'depart', width: 18 },
        { header: 'Masuk Site (X1)', key: 'ret', width: 16 },
        { header: 'TRV', key: 'trv', width: 7 },
        { header: 'CP', key: 'cp', width: 7 },
        { header: 'COS (Mess)', key: 'cos', width: 11 },
        { header: 'CP Diuangkan', key: 'cashedCp', width: 13 },
        { header: 'CT', key: 'ct', width: 7 },
        { header: 'Total Cuti/COS', key: 'tot', width: 14 },
        { header: 'POH & Tiket', key: 'poh', width: 24 },
        { header: 'Berangkat (Site→POH)', key: 'lgo', width: 20 },
        { header: 'Kembali (POH→Site)', key: 'lback', width: 20 },
        { header: 'Total Lumpsum PP', key: 'lpp', width: 20 }
      ];
      ws2.getRow(1).eachCell((cell, colNum) => {
        cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
        let fg = 'FF1E3A5F';
        if (colNum === 25) fg = 'FF15803D'; // Green depart
        if (colNum === 26) fg = 'FFC2410C'; // Orange return
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: fg } };
      });

      sim.visibleCycles.forEach(cyc => {
        const row = ws2.addRow({
          periode: `Periode ${cyc.cycle}`,
          status: cyc.isLocked ? 'Terkunci' : 'Proyeksi',
          roster: `${cyc.rosterCode} (${cyc.workPattern})`,
          site: `${formatDateID(cyc.siteStart, true)} – ${formatDateID(cyc.siteEnd, true)}`,
          totX: cyc.totalSiteX,
          ext: cyc.extendDays,
          sop: cyc.isExtendOverSop ? `Melebihi SOP (+${cyc.overSopExtendDays} hr)` : 'Sesuai SOP (≤42 hr)',
          early: cyc.earlyLeaveDays > 0 ? `H-${cyc.earlyLeaveDays}` : '0',
          earlyDed: cyc.earlyDeductionDays,
          klks: cyc.quarantineDays,
          qCe: cyc.earnedCEFromQuarantine,
          sl: cyc.totalSlDays,
          earnedCe: cyc.earnedCE,
          ce: cyc.ceDays,
          remCe: cyc.ceBalanceAfter,
          depart: `${CFG.labels.dayNamesShort[cyc.departDate.getDay()]}, ${formatDateID(cyc.departDate, true)}`,
          ret: formatDateID(cyc.returnSiteDate, true),
          trv: cyc.trvTotalDays,
          cp: cyc.cpDays,
          cos: cyc.cosDays,
          cashedCp: cyc.cashedCpDays,
          ct: cyc.ctDays,
          tot: cyc.totalAwayDays,
          poh: cyc.cosEnabled ? 'COS (Di Site, Tanpa TRV)' : `${cyc.pohCity} (${cyc.trvZone.hasFlightTicket ? 'Pesawat' : 'Non-Pesawat'})`,
          lgo: cyc.lumpsum.isConfigured ? cyc.lumpsum.depart.total : 0,
          lback: cyc.lumpsum.isConfigured ? cyc.lumpsum.return.total : 0,
          lpp: cyc.lumpsum.isConfigured ? cyc.lumpsum.grandTotal : 0
        });
        if (cyc.isExtendOverSop) {
          row.getCell(7).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEE2E2' } };
          row.getCell(7).font = { bold: true, color: { argb: 'FF991B1B' } };
        }
        if (cyc.cosEnabled) {
          row.getCell(20).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFCCFBF1' } };
          row.getCell(21).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFCCFBF1' } };
        }
        row.getCell(25).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDCFCE7' } };
        row.getCell(26).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFEDD5' } };
        [25, 26, 27].forEach(c => { row.getCell(c).numFmt = '#,##0'; });
      });

      if (sim.visibleCycles.length > 0) {
        const lastR = sim.visibleCycles.length + 1;
        const sumR = ws2.addRow({
          periode: 'TOTAL',
          totX: { formula: `SUM(E2:E${lastR})`, result: sim.visibleCycles.reduce((s, c) => s + c.totalSiteX, 0) },
          klks: { formula: `SUM(J2:J${lastR})`, result: sim.totalQuarantineDays },
          qCe: { formula: `SUM(K2:K${lastR})`, result: sim.totalEarnedCEFromQuarantine },
          sl: { formula: `SUM(L2:L${lastR})`, result: sim.visibleCycles.reduce((s, c) => s + c.totalSlDays, 0) },
          earnedCe: { formula: `SUM(M2:M${lastR})`, result: sim.totalEarnedCE },
          ce: { formula: `SUM(N2:N${lastR})`, result: sim.totalUsedCE },
          remCe: sim.remainingCE,
          cos: { formula: `SUM(T2:T${lastR})`, result: sim.visibleCycles.reduce((s, c) => s + c.cosDays, 0) },
          cashedCp: { formula: `SUM(U2:U${lastR})`, result: sim.totalCashedCpDays },
          lgo: { formula: `SUM(Y2:Y${lastR})`, result: sim.totalLumpsumDepart },
          lback: { formula: `SUM(Z2:Z${lastR})`, result: sim.totalLumpsumReturn },
          lpp: { formula: `SUM(AA2:AA${lastR})`, result: sim.totalLumpsumAll }
        });
        sumR.eachCell(c => { c.font = { bold: true }; });
        [25, 26, 27].forEach(c => { sumR.getCell(c).numFmt = '#,##0'; });
      }

      // SHEET 3: MASTER TARIF LUMPSUM AKTIF
      const ws3 = wb.addWorksheet('Master Tarif Lumpsum');
      ws3.columns = [
        { header: 'Kota POH', key: 'city', width: 26 },
        { header: 'Wilayah', key: 'region', width: 22 },
        { header: 'Zona TRV', key: 'trv', width: 18 },
        { header: `Berangkat (${state.employeeGrade})`, key: 'go', width: 20 },
        { header: `Kembali (${state.employeeGrade})`, key: 'back', width: 20 },
        { header: 'Total PP', key: 'pp', width: 18 }
      ];
      ws3.getRow(1).eachCell(cell => {
        cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A5F' } };
      });
      CFG.pohCities.forEach(c => {
        const l = getLumpsumForGradeAndCity(state.employeeGrade, c.name);
        const z = CFG.trvZones[c.zone];
        const r = ws3.addRow({
          city: c.name,
          region: c.region,
          trv: `${z.trvCode} (${z.trvDepart}+${z.trvReturn}=${z.trvDays} hr PP)`,
          go: l.isConfigured ? l.depart.total : 'Belum Diisi',
          back: l.isConfigured ? l.return.total : 'Belum Diisi',
          pp: l.isConfigured ? l.grandTotal : 'Belum Diisi'
        });
        if (l.isConfigured) {
          [4, 5, 6].forEach(col => { r.getCell(col).numFmt = '#,##0'; });
        }
      });
      ws3.addRow({});
      ws3.addRow({ city: 'Term & Condition Lumpsum:' }).getCell(1).font = { bold: true };
      CFG.lumpsumTerms.forEach(t => ws3.addRow({ city: t }));

      // SHEET 4: OVERRIDE & LIBUR NASIONAL
      const ws4 = wb.addWorksheet('Override & Libur Nasional');
      ws4.columns = [
        { header: 'Tanggal', key: 'tgl', width: 16 },
        { header: 'Kategori', key: 'kat', width: 20 },
        { header: 'Kode / Status', key: 'kode', width: 16 },
        { header: 'Keterangan', key: 'ket', width: 45 }
      ];
      ws4.getRow(1).eachCell(cell => {
        cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF334155' } };
      });
      Object.entries(state.manualOverrides || {}).sort().forEach(([iso, ov]) => {
        const sp = CFG.overrideTypes[ov.type];
        const renderedCell = sim.dayMap.get(iso);
        const codeTxt = (renderedCell && renderedCell.isOverride && renderedCell.code) ? renderedCell.code : (sp ? sp.code : ov.type);
        ws4.addRow({ tgl: iso, kat: 'Override Manual', kode: codeTxt, ket: `${sp ? sp.label : ''}${ov.note ? ' — ' + ov.note : ''}` });
      });
      sim.months.forEach(m => m.cells.forEach(cell => {
        if (cell.iso && cell.holiday) {
          ws4.addRow({ tgl: cell.iso, kat: cell.holiday.type === 'national' ? 'Libur Nasional' : 'Cuti Bersama', kode: cell.code || '-', ket: cell.holiday.name });
        }
      }));

      // SHEET 5: REFERENSI 19 KODE STATUS (kode.xlsx)
      if (Array.isArray(CFG.statusCodeReference) && CFG.statusCodeReference.length) {
        const ws5 = wb.addWorksheet('Referensi 19 Kode Status');
        ws5.columns = [
          { header: 'No', key: 'no', width: 6 },
          { header: 'KODE', key: 'code', width: 10 },
          { header: 'Keterangan', key: 'ket', width: 34 },
          { header: 'Aturan / Action', key: 'act', width: 52 },
          { header: 'Contoh Kasus', key: 'ex', width: 65 }
        ];
        ws5.getRow(1).eachCell(cell => {
          cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F766E' } };
        });
        CFG.statusCodeReference.forEach((r, i) => {
          const row = ws5.addRow({ no: i + 1, code: r.code, ket: r.keterangan, act: r.action, ex: r.contoh || '-' });
          row.getCell(2).font = { bold: true };
          row.alignment = { vertical: 'top', wrapText: true };
        });
      }

      const buf = await wb.xlsx.writeBuffer();
      const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const safeName = (state.employeeName || 'Karyawan').replace(/[^a-zA-Z0-9_-]+/g, '_');
      const fileName = `BJL_Timesheet_Lumpsum_${safeName}_${sim.startDate.getFullYear()}.xlsx`;
      triggerDownload(blob, fileName);
      showToast(`File Excel "${fileName}" berhasil diunduh.`);
    } catch (err) {
      console.error('BJL Excel export error:', err);
      showToast('Gagal mengekspor Excel BJL.');
    }
  }

  function triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function showToast(msg) {
    if (window.APP_SHOW_TOAST) window.APP_SHOW_TOAST(msg);
  }

  // ---------- PERSISTENCE & RENDER LOOP ----------
  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (_) {}
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) applyImportedPayload(JSON.parse(raw));
    } catch (_) {}
  }

  function resetToDefaults() {
    Object.assign(state, createDefaultState());
    saveAndRender();
    showToast('Simulasi BJL dikembalikan ke pengaturan default.');
  }

  function renderAll() {
    lastSim = runSimulation();
    syncFormInputs();
    renderHintsAndPrintBar(lastSim);
    renderKPIs(lastSim);
    renderMatrix(lastSim);
    renderInspector(lastSim);
    renderCyclesTable(lastSim);
  }

  function saveAndRender() {
    saveState();
    renderAll();
  }

  // ---------- EVENT BINDINGS ----------
  function bindEvents() {
    const bind = (id, key, transform) => {
      const el = document.getElementById(id);
      if (!el) return;
      const evt = el.tagName === 'SELECT' || el.type === 'date' ? 'change' : 'input';
      el.addEventListener(evt, () => {
        state[key] = transform ? transform(el.value) : el.value;
        saveAndRender();
      });
    };

    bind('bjlName', 'employeeName');
    bind('bjlNik', 'employeeNik');
    bind('bjlDept', 'employeeDepartment');
    bind('bjlRole', 'employeeRole');

    // Grade otomatis mengisi & mengunci Siklus Roster
    document.getElementById('bjlGrade')?.addEventListener('change', (e) => {
      state.employeeGrade = e.target.value;
      state.rosterCode = getRosterForGrade(state.employeeGrade);
      saveAndRender();
      showToast(`Grade ${state.employeeGrade} → Siklus Roster otomatis terkunci ke ${state.rosterCode}.`);
    });

    bind('bjlPattern', 'workPattern');
    bind('bjlFirstOffRefDate', 'firstOffRefDate');
    bind('bjlPohCity', 'pohCity');
    bind('bjlJoinDate', 'joinDate');
    bind('bjlStartDate', 'startDate');
    bind('bjlCeRounding', 'extraLeaveRounding');
    bind('bjlViewMode', 'viewMode');

    document.getElementById('bjlAutoCt')?.addEventListener('change', (e) => {
      state.autoCtFromBracket = e.target.checked;
      saveAndRender();
    });

    document.getElementById('bjlCtBalance')?.addEventListener('change', (e) => {
      state.annualLeaveBalance = clampInt(e.target.value, 0, 60, 12);
      saveAndRender();
    });

    document.getElementById('bjlDefaultCP')?.addEventListener('change', (e) => {
      state.defaultPeriodicDays = clampInt(e.target.value, 1, 30, 14);
      saveAndRender();
    });

    document.getElementById('bjlShowHolidays')?.addEventListener('change', (e) => {
      state.showHolidays = e.target.checked;
      saveAndRender();
    });

    document.getElementById('bjlBtnClearOverrides')?.addEventListener('click', () => {
      state.manualOverrides = {};
      saveAndRender();
      showToast('Semua override manual BJL telah dihapus.');
    });

    document.getElementById('bjlBtnUnlockAll')?.addEventListener('click', () => {
      state.lockedCycles = {};
      saveAndRender();
      showToast('Semua kunci periode BJL telah dibuka.');
    });

    document.getElementById('bjlBtnClearCycleCustom')?.addEventListener('click', () => {
      state.cycleExtends = {};
      state.cycleEarlyLeaves = {};
      state.cycleCosEnabled = {};
      state.cycleCosDays = {};
      state.ceAllocations = {};
      state.cyclePeriodicDays = {};
      saveAndRender();
      showToast('Extend, Percepatan, COS, Ambil CE & durasi CP custom BJL di-reset.');
    });

    document.getElementById('bjlBtnClearCT')?.addEventListener('click', () => {
      state.ctAllocations = {};
      saveAndRender();
      showToast('Alokasi CT periode BJL di-reset ke 0.');
    });

    // BJL Scenario Modal
    const scModal = document.getElementById('bjlScenarioModal');
    document.getElementById('bjlBtnCloseScenario')?.addEventListener('click', () => scModal?.classList.remove('open'));
    scModal?.addEventListener('click', (e) => { if (e.target === scModal) scModal.classList.remove('open'); });

    document.getElementById('bjlBtnSaveScenario')?.addEventListener('click', () => {
      const inp = document.getElementById('bjlInputScenarioName');
      const name = (inp?.value || '').trim() || `BJL ${state.employeeName} (${state.rosterCode} - ${state.pohCity})`;
      const list = getSavedScenarios();
      list.unshift({
        name,
        savedAt: new Date().toISOString(),
        meta: `${state.rosterCode} (${state.workPattern}) • Grade ${state.employeeGrade} • POH ${state.pohCity} • Mulai ${state.startDate}`,
        data: JSON.parse(JSON.stringify({ ...state, customLumpsum: getCustomLumpsumStore() }))
      });
      setSavedScenarios(list.slice(0, 20));
      if (inp) inp.value = '';
      renderScenarioModalList();
      showToast(`Skenario BJL "${name}" tersimpan.`);
    });

    document.getElementById('bjlBtnExportJson')?.addEventListener('click', exportScenarioJson);
    document.getElementById('bjlBtnCopyShareFromModal')?.addEventListener('click', copyShareLink);

    const fileInput = document.getElementById('bjlImportJsonFile');
    document.getElementById('bjlBtnImportJson')?.addEventListener('click', () => fileInput?.click());
    fileInput?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result));
          const target = parsed.state ? { ...parsed.state, customLumpsum: parsed.customLumpsum } : parsed;
          if (applyImportedPayload(target)) {
            saveAndRender();
            scModal?.classList.remove('open');
            showToast(`File skenario BJL "${file.name}" dimuat.`);
          } else {
            showToast('Format file JSON BJL tidak dikenali.');
          }
        } catch (_) {
          showToast('Gagal membaca file JSON.');
        }
        fileInput.value = '';
      };
      reader.readAsText(file);
    });
  }

  window.BJL_APP = {
    reset: resetToDefaults,
    exportExcel: exportToExcel,
    shareLink: copyShareLink,
    openScenario: () => {
      renderScenarioModalList();
      document.getElementById('bjlScenarioModal')?.classList.add('open');
    },
    showConfig: () => {
      const pre = document.getElementById('configPreviewCode');
      if (pre) pre.textContent = JSON.stringify(CFG, null, 2);
      document.getElementById('configModal')?.classList.add('open');
    },
    refreshSignatures: renderSignatures,
    rerender: renderAll,
    getCustomLumpsumStore,
    saveCustomLumpsumStore,
    getLumpsumForGradeAndCity,
    getRosterForGrade,
    formatRp
  };

  document.addEventListener('DOMContentLoaded', () => {
    const fromHash = loadFromHash();
    if (!fromHash) loadState();
    renderStaticControls();
    bindEvents();
    renderAll();
    if (fromHash) showToast('Simulasi BJL dimuat dari link yang dibagikan.');
  });
})();
