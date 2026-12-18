import { NextResponse } from 'next/server';
import { getSystemControl, updatePumpControl } from '@/lib/db/queries';
import { checkAdmin } from '@/lib/security/auth';
import { assertSameOrigin, handleRouteError, jsonError, readJsonObject } from '@/lib/security/http';
import { parseControlInput } from '@/lib/security/validate';

/**
 * GET /api/control
 * Membaca status mode dan switch pompa (publik, hanya baca — dipakai pelihat juga)
 */
export async function GET() {
  try {
    const control = await getSystemControl();
    return NextResponse.json({ success: true, control });
  } catch (error: unknown) {
    return handleRouteError(error, 'GET /api/control', 'Gagal membaca kontrol');
  }
}

/**
 * POST /api/control
 * Mengubah mode, saklar pompa, ambang batas PPM, atau jeda cooldown.
 * Wajib login admin (perbaikan audit #2).
 */
export async function POST(req: Request) {
  try {
    assertSameOrigin(req);

    const auth = checkAdmin(req);
    if (!auth.ok) return jsonError(auth.status, auth.error);

    const body = await readJsonObject(req);
    const current = await getSystemControl();
    const input = parseControlInput(body, current);

    // Jika beralih mode dan state tidak ditentukan, matikan pompa dulu demi keselamatan
    if (input.mode !== undefined && input.state === undefined) {
      input.state = false;
    }

    // Cooldown TETAP berjalan dan tidak di-reset otomatis saat ubah angka/mode
    const updated = await updatePumpControl({
      ...input,
      reset_cooldown: input.reset_cooldown === true,
    });

    return NextResponse.json({
      success: true,
      message: 'Konfigurasi kontrol berhasil diperbarui',
      control: updated,
    });
  } catch (error: unknown) {
    return handleRouteError(error, 'POST /api/control', 'Gagal memperbarui kontrol');
  }
}
