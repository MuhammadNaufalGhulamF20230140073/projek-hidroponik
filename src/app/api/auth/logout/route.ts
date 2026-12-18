import { NextResponse } from 'next/server';
import { SESSION_COOKIE, sessionCookieOptions } from '@/lib/security/auth';
import { assertSameOrigin, handleRouteError } from '@/lib/security/http';

/** POST /api/auth/logout — hapus cookie sesi admin. */
export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const res = NextResponse.json({ success: true, message: 'Berhasil keluar.' });
    res.cookies.set(SESSION_COOKIE, '', { ...sessionCookieOptions, maxAge: 0 });
    return res;
  } catch (error: unknown) {
    return handleRouteError(error, 'POST /api/auth/logout', 'Gagal keluar');
  }
}
