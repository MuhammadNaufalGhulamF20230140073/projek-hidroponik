import { NextResponse } from 'next/server';
import { getSensorLogs } from '@/lib/db/queries';
import { handleRouteError } from '@/lib/security/http';
import { parseHistoryLimit } from '@/lib/security/validate';

/**
 * GET /api/history?limit=30
 * Mengambil deret log histori untuk visualisasi grafik (1–100 baris)
 */
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const limit = parseHistoryLimit(searchParams.get('limit'));

    const logs = await getSensorLogs(limit);
    return NextResponse.json({ success: true, count: logs.length, data: logs });
  } catch (error: unknown) {
    return handleRouteError(error, 'GET /api/history', 'Gagal membaca riwayat log');
  }
}
