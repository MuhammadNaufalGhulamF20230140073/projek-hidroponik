/**
 * Logika cooldown / jatah siklus pompa otomatis (dipindah dari /api/sensor, audit #15).
 *
 * File ini sengaja TANPA import dan tanpa akses database, supaya bisa dites langsung
 * dengan `npm test` (node --test). Route /api/sensor memanggil fungsi di sini lalu
 * menyimpan hasilnya ke database.
 *
 * Aturan:
 * - Satu "periode" (jendela) berlangsung `cooldown_minutes` sejak dosing otomatis mulai.
 * - Satu siklus dihitung saat ESP32 melapor dosing OTOMATIS selesai (dosingCompleted).
 * - Jika jumlah siklus sudah mencapai `cooldown_max_cycles` dan periode belum habis,
 *   pompa dikunci (cooldown) — kecuali pompa sedang memompa (biarkan menyelesaikan target).
 * - Setelah periode habis, hitungan siklus kembali 0.
 */

/** Bagian pengaturan kontrol yang dipakai logika cooldown. */
export interface CooldownControl {
  pump_mode?: string;
  cooldown_enabled?: boolean;
  cooldown_minutes?: number;
  cooldown_max_cycles?: number;
  cycle_count?: number;
  window_started_at?: string | null;
  last_dosing_at?: string | null;
}

/** Perubahan yang harus disimpan ke database (diterapkan berurutan). */
export interface CooldownUpdate {
  cycle_count?: number;
  window_started_at?: string | null;
  last_dosing_at?: string | null;
}

/** Laporan dari ESP32 yang relevan untuk cooldown. */
export interface DeviceReport {
  isPumpOn: boolean;
  dosingStarted: boolean;
  dosingCompleted: boolean;
}

/** Penanda "belum ada periode berjalan" (dipakai sejak versi lama). */
const NO_WINDOW_ELAPSED = 999999;

export function getCooldownSettings(control: CooldownControl) {
  return {
    enabled: control.cooldown_enabled !== false,
    totalSeconds: Math.max(1, control.cooldown_minutes || 60) * 60,
    maxCycles: Math.max(1, control.cooldown_max_cycles || 1),
  };
}

/** Awal periode (ms): window_started_at, atau last_dosing_at untuk data lama; 0 = belum ada. */
function getWindowStartMs(control: CooldownControl): number {
  if (control.window_started_at) return new Date(control.window_started_at).getTime();
  if (control.last_dosing_at) return new Date(control.last_dosing_at).getTime();
  return 0;
}

/**
 * Status cooldown untuk dashboard (GET /api/sensor). Tidak mengubah database.
 * `windowExpired` = periode sudah habis, jadi jatah siklus dianggap kembali 0.
 */
export function getCooldownStatus(control: CooldownControl, nowMs: number) {
  const { enabled, totalSeconds, maxCycles } = getCooldownSettings(control);
  let currentCycles = control.cycle_count || 0;
  let isInCooldown = false;
  let remainingSeconds = 0;
  let windowExpired = false;

  if (enabled) {
    const windowStartMs = getWindowStartMs(control);
    if (windowStartMs > 0) {
      const elapsedSeconds = Math.max(0, Math.round((nowMs - windowStartMs) / 1000));
      if (elapsedSeconds < totalSeconds) {
        if (currentCycles >= maxCycles) {
          isInCooldown = true;
          remainingSeconds = totalSeconds - elapsedSeconds;
        }
      } else {
        currentCycles = 0;
        windowExpired = true;
      }
    }
  }

  return { enabled, isInCooldown, remainingSeconds, maxCycles, currentCycles, windowExpired };
}

/**
 * Hitung apa yang terjadi saat ESP32 mengirim laporan (POST /api/sensor).
 * `updates` harus disimpan berurutan; `inCooldown` & `remainingSeconds` dikirim balik ke ESP32.
 * Siklus hanya dihitung dari tanda resmi dosing OTOMATIS (perbaikan audit #8).
 */
export function planCooldownOnReport(control: CooldownControl, report: DeviceReport, nowMs: number) {
  const { enabled, totalSeconds, maxCycles } = getCooldownSettings(control);
  const updates: CooldownUpdate[] = [];
  let inCooldown = false;
  let remainingSeconds = 0;

  if (!enabled) return { updates, inCooldown, remainingSeconds };

  const nowIso = new Date(nowMs).toISOString();
  let windowStartMs = getWindowStartMs(control);
  let elapsed = windowStartMs > 0 ? Math.max(0, Math.round((nowMs - windowStartMs) / 1000)) : NO_WINDOW_ELAPSED;
  let currentCycles = control.cycle_count || 0;

  // Periode sudah habis: jatah siklus kembali 0
  if (windowStartMs > 0 && elapsed >= totalSeconds) {
    currentCycles = 0;
    windowStartMs = 0;
    elapsed = NO_WINDOW_ELAPSED;
    updates.push({ cycle_count: 0, window_started_at: null });
  }

  const isAuto = control.pump_mode === 'auto';
  const pumpJustStarted = report.dosingStarted && isAuto;
  const pumpJustFinished = report.dosingCompleted && isAuto;

  // 1. Dosing otomatis mulai di awal periode baru
  if (pumpJustStarted && (windowStartMs === 0 || elapsed >= totalSeconds)) {
    windowStartMs = nowMs;
    elapsed = 0;
    updates.push({ window_started_at: nowIso, last_dosing_at: nowIso });
  }

  // 2. Dosing otomatis selesai = 1 siklus
  if (pumpJustFinished) {
    // Laporan "mulai" tidak pernah diterima (mis. kiriman hilang): periode dimulai sekarang,
    // jadi sisa waktu dihitung penuh (dulu terbaca 0 detik, temuan 15a)
    const startsNewWindow = windowStartMs === 0;
    if (startsNewWindow) {
      windowStartMs = nowMs;
      elapsed = 0;
    }

    const newCycles = currentCycles + 1;
    currentCycles = newCycles;
    updates.push({
      cycle_count: newCycles,
      last_dosing_at: nowIso,
      ...(startsNewWindow ? { window_started_at: nowIso } : {}),
    });

    if (newCycles >= maxCycles) {
      inCooldown = true;
      remainingSeconds = Math.max(0, totalSeconds - elapsed);
    }
  } else if (currentCycles >= maxCycles && windowStartMs > 0 && elapsed < totalSeconds) {
    // Jatah habis & periode belum selesai. Jika pompa masih memompa, jangan kunci paksa
    // agar dapat menyelesaikan targetnya.
    if (!report.isPumpOn) {
      inCooldown = true;
      remainingSeconds = Math.max(0, totalSeconds - elapsed);
    }
  }

  return { updates, inCooldown, remainingSeconds };
}
