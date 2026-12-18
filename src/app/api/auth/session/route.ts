import { NextResponse } from 'next/server';
import { checkAdmin, isAdminAuthConfigured } from '@/lib/security/auth';

/** GET /api/auth/session — apakah pengunjung boleh mengubah kontrol. */
export async function GET(req: Request) {
  const auth = checkAdmin(req);
  return NextResponse.json(
    { success: true, authenticated: auth.ok, configured: isAdminAuthConfigured() },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
