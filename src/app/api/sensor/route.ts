import { NextResponse } from 'next/server';
import { insertSensorLog, getLatestSensorLog, getSystemControl, updatePumpControl } from '@/lib/db/queries';
import { checkDevice } from '@/lib/security/auth';
import { getClientIp, handleRouteError, jsonError, readJsonObject } from '@/lib/security/http';
import { rateLimit } from '@/lib/security/rateLimit';
import { parseSensorInput } from '@/lib/security/validate';
import { getCooldownSettings, getCooldownStatus, planCooldownOnReport } from '@/lib/cooldown';

/**
 * GET /api/sensor
 * Mengambil data sensor terbaru untuk dashboard, status online, & status cooldown
 */
export async function GET() {
  try {
    // getSystemControl lebih dulu: ia membuat tabel sendiri bila database masih kosong,
    // sehingga getLatestSensorLog (yang kini melempar error, R4) tidak gagal terus di database baru.
    const control = await getSystemControl();
    const latest = await getLatestSensorLog();

    // 1. Server-side heartbeat detection
    const nowServer = Date.now();
    const logTime = latest?.created_at ? new Date(latest.created_at).getTime() : 0;
    const diffSeconds = logTime > 0 ? Math.round((nowServer - logTime) / 1000) : 9999;
    const is_online = Boolean(latest && diffSeconds >= 0 && diffSeconds <= 15);

    // 2. Hitung sisa waktu Cooldown & Batasan Siklus (logika di src/lib/cooldown.ts)
    const status = getCooldownStatus(control, nowServer);
    if (status.windowExpired) {
      // Jendela waktu jeda sudah selesai, jatah siklus kembali segar (0 terpakai)
      control.cycle_count = 0;
      control.window_started_at = undefined;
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
        enabled: status.enabled,
        is_in_cooldown: status.isInCooldown,
        remaining_seconds: status.remainingSeconds,
        remaining_minutes: Math.ceil(status.remainingSeconds / 60),
        max_cycles: status.maxCycles,
        current_cycles: status.currentCycles,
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
    const settings = getCooldownSettings(control);

    // Hitung cooldown & jatah siklus (logika di src/lib/cooldown.ts).
    // Siklus hanya dihitung dari tanda resmi dosing OTOMATIS ESP32 (perbaikan audit #8).
    const plan = planCooldownOnReport(
      control,
      { isPumpOn: isPumpNowOn, dosingStarted: dosing_started, dosingCompleted: dosing_completed },
      Date.now()
    );
    // Semua perubahan digabung jadi SATU simpanan (perbaikan audit ulang R6). Hasilnya sama dengan
    // menyimpan berurutan: tiap kolom berakhir dengan nilai terakhirnya. Pengaturan yang sudah dibaca
    // di atas dipakai ulang, jadi tidak dibaca lagi dari database.
    if (plan.updates.length > 0) {
      const merged = Object.assign({}, ...plan.updates);
      control = await updatePumpControl(merged, control);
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
        cooldown_enabled: settings.enabled,
        cooldown_max_cycles: settings.maxCycles,
        cycle_count: Number(control.cycle_count ?? 0),
        in_cooldown: plan.inCooldown,
        cooldown_remaining_seconds: plan.remainingSeconds,
      },
    });
  } catch (error: unknown) {
    return handleRouteError(error, 'POST /api/sensor', 'Gagal menyimpan data sensor');
  }
}
