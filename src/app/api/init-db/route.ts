import { NextResponse, connection } from 'next/server';
import { initDatabase } from '@/lib/db/queries';
import { checkAdmin } from '@/lib/security/auth';
import { assertSameOrigin, handleRouteError, jsonError } from '@/lib/security/http';

/**
 * POST /api/init-db
 * Inisialisasi tabel Vercel Postgres. Wajib login admin (perbaikan audit #2).
 * (Dulu GET publik; diganti POST agar tidak bisa dipicu lewat link/crawler.)
 */
export async function POST(req: Request) {
  // Paksa dijalankan saat request, bukan di-prerender saat build
  await connection();

  try {
    assertSameOrigin(req);

    const auth = checkAdmin(req);
    if (!auth.ok) return jsonError(auth.status, auth.error);

    const res = await initDatabase();
    return NextResponse.json({ success: true, ...res });
  } catch (error: unknown) {
    return handleRouteError(error, 'POST /api/init-db', 'Gagal inisialisasi database');
  }
}
