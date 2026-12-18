import { NextResponse } from 'next/server';
import {
  SESSION_COOKIE,
  createSessionToken,
  getAdminAuthProblem,
  sessionCookieOptions,
  verifyAdminPassword,
} from '@/lib/security/auth';
import { assertSameOrigin, getClientIp, handleRouteError, jsonError, readJsonObject } from '@/lib/security/http';
import { clearRateLimit, rateLimit } from '@/lib/security/rateLimit';

/**
 * POST /api/auth/login  { password }
 * Maksimal 5 percobaan per 15 menit per IP untuk menahan brute force.
 */
export async function POST(req: Request) {
  try {
    assertSameOrigin(req);

    // ADMIN_PASSWORD dan (di production) AUTH_SECRET wajib ada (perbaikan audit ulang R7)
    const authProblem = getAdminAuthProblem();
    if (authProblem) {
      return jsonError(503, authProblem);
    }

    const limitKey = `login:${getClientIp(req)}`;
    const limit = rateLimit(limitKey, 5, 15 * 60_000);
    if (!limit.allowed) {
      return jsonError(429, `Terlalu banyak percobaan login. Coba lagi dalam ${Math.ceil(limit.retryAfterSeconds / 60)} menit.`);
    }

    const body = await readJsonObject(req, 1024);
    const password = typeof body.password === 'string' ? body.password : '';

    if (!password || !verifyAdminPassword(password)) {
      return jsonError(401, 'Password salah.');
    }

    clearRateLimit(limitKey);

    const res = NextResponse.json({ success: true, message: 'Berhasil masuk.' });
    res.cookies.set(SESSION_COOKIE, createSessionToken(), sessionCookieOptions);
    return res;
  } catch (error: unknown) {
    return handleRouteError(error, 'POST /api/auth/login', 'Gagal memproses login');
  }
}
