import { NextResponse } from 'next/server';
import { insertSensorLog, getLatestSensorLog, getSystemControl, updatePumpControl } from '@/lib/db/queries';
import { checkDevice } from '@/lib/security/auth';
import { getClientIp, handleRouteError, jsonError, readJsonObject } from '@/lib/security/http';
import { rateLimit } from '@/lib/security/rateLimit';
import { parseSensorInput } from '@/lib/security/validate';

/**
 * GET /api/sensor
 * Mengambil data sensor terbaru untuk dashboard, status online, & status cooldown
 */
export async function GET() {
  try {
    const latest = await getLatestSensorLog();
    const control = await getSystemControl();

    // 1. Server-side heartbeat detection
    const nowServer = Date.now();
    const logTime = latest?.created_at ? new Date(latest.created_at).getTime() : 0;
    const diffSeconds = logTime > 0 ? Math.round((nowServer - logTime) / 1000) : 9999;
    const is_online = Boolean(latest && diffSeconds >= 0 && diffSeconds <= 15);

    // 2. Hitung sisa waktu Cooldown & Batasan Siklus (Rate Limiting)
    let is_in_cooldown = false;
    let cooldown_remaining_seconds = 0;
    const isCooldownEnabled = control.cooldown_enabled !== false;
    const cooldownTotalSeconds = Math.max(1, (control.cooldown_minutes || 60)) * 60;
    const maxCycles = Math.max(1, control.cooldown_max_cycles || 1);
    let currentCycles = control.cycle_count || 0;

    if (isCooldownEnabled) {
      const windowStartMs = control.window_started_at
        ? new Date(control.window_started_at).getTime()
        : (control.last_dosing_at ? new Date(control.last_dosing_at).getTime() : 0);

      if (windowStartMs > 0) {
        const elapsedSeconds = Math.max(0, Math.round((nowServer - windowStartMs) / 1000));
        if (elapsedSeconds < cooldownTotalSeconds) {
          if (currentCycles >= maxCycles) {
            is_in_cooldown = true;
            cooldown_remaining_seconds = cooldownTotalSeconds - elapsedSeconds;
          }
        } else {
          // Jendela waktu jeda sudah selesai, jatah siklus kembali segar (0 terpakai)
          currentCycles = 0;
          control.cycle_count = 0;
          control.window_started_at = undefined;
        }
      }
    }

    // 3. Status pompa yang selaras dengan mode operasi (cegah flicker delay status tunda saat mode manual)
    const effectiveLatest = latest ? {
      ...latest,
      status_pompa: control.pump_mode === 'manual' ? Boolean(control.pump_state) : Boolean(latest.status_pompa),
    } : null;

    return NextResponse.json({
      success: true,
      data: effectiveLatest,
      control,
      is_online,
      last_seen_seconds: diffSeconds,
      cooldown: {
        enabled: isCooldownEnabled,
        is_in_cooldown,
        remaining_seconds: cooldown_remaining_seconds,
        remaining_minutes: Math.ceil(cooldown_remaining_seconds / 60),
        max_cycles: maxCycles,
        current_cycles: currentCycles,
      },
    });
  } catch (error: unknown) {
    return handleRouteError(error, 'GET /api/sensor', 'Gagal membaca sensor');
  }
}

/**
 * POST /api/sensor
 * Menerima payload telemetri dari ESP32
 */
export async function POST(req: Request) {
  try {
    // Kunci alat ESP32 (perbaikan audit #3) — masa transisi diatur DEVICE_KEY_REQUIRED
    const device = checkDevice(req);
    if (!device.ok) return jsonError(401, device.error);

    // ESP32 mengirim tiap 2–4 detik (≈15–30/menit); batasi 90/menit per IP untuk menahan spam
    const limit = rateLimit(`sensor:${getClientIp(req)}`, 90, 60_000);
    if (!limit.allowed) {
      return jsonError(429, `Terlalu banyak data. Coba lagi dalam ${limit.retryAfterSeconds} detik.`);
    }

    // Data rusak / di luar rentang wajar ditolak 400 dan tidak disimpan
    const body = await readJsonObject(req);
    const { adc_raw, tegangan, ppm_raw, ppm_stabil, status_pompa, dosing_started, dosing_completed } =
      parseSensorInput(body);

    const isPumpNowOn = Boolean(status_pompa);

    // Simpan ke Vercel Postgres
    const savedLog = await insertSensorLog({
      adc_raw,
      tegangan,
      ppm_raw,
      ppm_stabil,
      status_pompa,
    });

    let control = await getSystemControl();
    const isCooldownEnabled = control.cooldown_enabled !== false;
    const cooldownTotalSeconds = Math.max(1, (control.cooldown_minutes || 60)) * 60;
    const maxCycles = Math.max(1, control.cooldown_max_cycles || 1);
    const nowServerPost = Date.now();

    // Hitung apakah saat ini sedang dalam cooldown & batas siklus
    let isCurrentlyInCooldown = false;
    let cooldown_remaining_seconds = 0;

    if (isCooldownEnabled) {
      let windowStartMs = control.window_started_at
        ? new Date(control.window_started_at).getTime()
        : (control.last_dosing_at ? new Date(control.last_dosing_at).getTime() : 0);
      let elapsed = windowStartMs > 0 ? Math.max(0, Math.round((nowServerPost - windowStartMs) / 1000)) : 999999;
      let currentCycles = control.cycle_count || 0;

      // Reset jika durasi periode jendela waktu sudah selesai
      if (windowStartMs > 0 && elapsed >= cooldownTotalSeconds) {
        currentCycles = 0;
        windowStartMs = 0;
        elapsed = 999999;
        control = await updatePumpControl({
          cycle_count: 0,
          window_started_at: null,
        });
      }

      // Siklus hanya dihitung dari tanda resmi ESP32 (dosingStarted / dosingCompleted),
      // yang dikirim khusus saat dosing OTOMATIS. Dulu perubahan status pompa ON -> OFF juga
      // dihitung, sehingga pindah Manual -> Auto saat pompa menyala terhitung 1 siklus dan
      // bisa langsung mengunci cooldown (perbaikan audit #8).
      const pumpJustStarted = dosing_started && control.pump_mode === 'auto';
      // SIKLUS HANYA DIHITUNG KETIKA SELESAI (HIDUP -> MATI):
      const pumpJustFinished = dosing_completed && control.pump_mode === 'auto';

      // 1. Jika pompa baru saja mulai hidup di awal periode baru:
      if (pumpJustStarted) {
        if (windowStartMs === 0 || elapsed >= cooldownTotalSeconds) {
          windowStartMs = nowServerPost;
          elapsed = 0;
          control = await updatePumpControl({
            window_started_at: new Date().toISOString(),
            last_dosing_at: new Date().toISOString(),
          });
        }
      }

      // 2. Jika pompa baru saja selesai mati setelah menyala (HIDUP -> MATI = 1x SIKLUS):
      if (pumpJustFinished) {
        const newCycles = currentCycles + 1;
        currentCycles = newCycles;
        const willLock = newCycles >= maxCycles;

        control = await updatePumpControl({
          cycle_count: newCycles,
          last_dosing_at: new Date().toISOString(),
          ...(windowStartMs === 0 ? { window_started_at: new Date().toISOString() } : {}),
        });

        if (willLock) {
          isCurrentlyInCooldown = true;
          cooldown_remaining_seconds = Math.max(0, cooldownTotalSeconds - elapsed);
        }
      } else if (currentCycles >= maxCycles && windowStartMs > 0 && elapsed < cooldownTotalSeconds) {
        // Jika jatah sudah habis dan belum waktunya reset:
        // Catatan: Jika pompa saat ini masih aktif memompa, jangan kunci paksa agar dapat menyelesaikan targetnya
        if (!isPumpNowOn) {
          isCurrentlyInCooldown = true;
          cooldown_remaining_seconds = Math.max(0, cooldownTotalSeconds - elapsed);
        }
      }
    }

    return NextResponse.json({
      success: true,
      message: 'Data sensor tersimpan',
      saved_id: savedLog.id,
      // Respon instruksi kontrol untuk ESP32
      control: {
        mode: control.pump_mode,
        state: control.pump_state,
        target_ppm_min: Number(control.target_ppm_min ?? 560),
        target_ppm_max: Number(control.target_ppm_max ?? 840),
        cooldown_minutes: Number(control.cooldown_minutes ?? 60),
        cooldown_enabled: isCooldownEnabled,
        cooldown_max_cycles: maxCycles,
        cycle_count: Number(control.cycle_count ?? 0),
        in_cooldown: isCurrentlyInCooldown,
        cooldown_remaining_seconds: cooldown_remaining_seconds,
      },
    });
  } catch (error: unknown) {
    return handleRouteError(error, 'POST /api/sensor', 'Gagal menyimpan data sensor');
  }
}
