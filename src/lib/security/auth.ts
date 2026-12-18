import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

/**
 * Autentikasi:
 * - Siapa pun yang membuka web = PELIHAT (hanya baca).
 * - Mengubah pompa & pengaturan = ADMIN (audit #2): password tunggal (ADMIN_PASSWORD)
 *   → cookie sesi bertanda tangan HMAC, berlaku 12 jam.
 * - Alat ESP32 (audit #3): header `X-Device-Key` dicocokkan dengan DEVICE_API_KEY.
 */

export const SESSION_COOKIE = 'hidro_session';
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 12; // 12 jam

const isProduction = process.env.NODE_ENV === 'production';

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

/**
 * Kunci tanda tangan cookie sesi (perbaikan audit ulang R7):
 * - Production WAJIB punya AUTH_SECRET. Dulu, bila kosong, password admin dipakai sebagai kunci,
 *   sehingga cookie sesi yang bocor bisa dipakai menebak password tanpa batas percobaan.
 *   (Di komputer lokal / development, password masih boleh dipakai sebagai cadangan.)
 * - Sidik (hash) ADMIN_PASSWORD ikut masuk kunci: mengganti password = semua sesi lama tidak berlaku.
 */
function getSessionSecret(): string | null {
  const password = process.env.ADMIN_PASSWORD;
  const secret = process.env.AUTH_SECRET || (isProduction ? null : password);
  if (!password || !secret) return null;
  const passwordFingerprint = createHash('sha256').update(password).digest('hex');
  return `${secret}.${passwordFingerprint}`;
}

export function isAdminAuthConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSWORD);
}

/** Pesan jika login admin belum bisa dipakai karena pengaturan server belum lengkap; null = siap. */
export function getAdminAuthProblem(): string | null {
  if (!process.env.ADMIN_PASSWORD) return 'Login admin belum dikonfigurasi di server (ADMIN_PASSWORD).';
  if (!getSessionSecret()) return 'Kunci sesi belum dikonfigurasi di server (AUTH_SECRET).';
  return null;
}

export function verifyAdminPassword(password: string): boolean {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return false;
  return safeEqual(password, expected);
}

function sign(payload: string, secret: string): string {
  return createHmac('sha256', secret).update(payload).digest('base64url');
}

export function createSessionToken(): string {
  const secret = getSessionSecret();
  if (!secret) throw new Error('ADMIN_PASSWORD / AUTH_SECRET belum diatur');
  const expiresAt = Date.now() + SESSION_MAX_AGE_SECONDS * 1000;
  const payload = `admin.${expiresAt}`;
  return `${payload}.${sign(payload, secret)}`;
}

export function isValidSessionToken(token: string | undefined | null): boolean {
  const secret = getSessionSecret();
  if (!token || !secret) return false;

  const parts = token.split('.');
  if (parts.length !== 3 || parts[0] !== 'admin') return false;

  const [role, expiresRaw, signature] = parts;
  const expiresAt = Number(expiresRaw);
  if (!Number.isFinite(expiresAt) || expiresAt < Date.now()) return false;

  return safeEqual(signature, sign(`${role}.${expiresRaw}`, secret));
}

export type AdminCheck =
  | { ok: true }
  | { ok: false; status: 401 | 503; error: string };

/**
 * Cek apakah request berasal dari admin yang sudah login.
 * - Production tanpa ADMIN_PASSWORD → 503 (sengaja terkunci, lebih aman daripada terbuka).
 * - Development tanpa ADMIN_PASSWORD → dibiarkan terbuka agar mode simulasi mudah dipakai.
 */
export function checkAdmin(req: Request): AdminCheck {
  if (!isAdminAuthConfigured()) {
    if (!isProduction) return { ok: true };
    return { ok: false, status: 503, error: 'Login admin belum dikonfigurasi di server (ADMIN_PASSWORD).' };
  }

  const problem = getAdminAuthProblem();
  if (problem) return { ok: false, status: 503, error: problem };

  const token = readCookie(req, SESSION_COOKIE);
  if (!isValidSessionToken(token)) {
    return { ok: false, status: 401, error: 'Sesi berakhir atau belum login. Silakan masuk sebagai admin.' };
  }
  return { ok: true };
}

export type DeviceCheck =
  | { ok: true; authenticated: boolean }
  | { ok: false; error: string };

/**
 * Cek kunci alat ESP32 dari header `X-Device-Key` (perbaikan audit #3).
 * Masa transisi: selama DEVICE_KEY_REQUIRED bukan "true", request TANPA header tetap diterima
 * (agar firmware lama tidak terputus), tetapi request dengan kunci SALAH selalu ditolak.
 */
export function checkDevice(req: Request): DeviceCheck {
  const expected = process.env.DEVICE_API_KEY;
  const provided = req.headers.get('x-device-key');
  const required = process.env.DEVICE_KEY_REQUIRED === 'true';

  if (!expected) {
    if (required) return { ok: false, error: 'DEVICE_API_KEY belum diatur di server.' };
    return { ok: true, authenticated: false };
  }

  if (provided) {
    return safeEqual(provided, expected)
      ? { ok: true, authenticated: true }
      : { ok: false, error: 'Kunci alat tidak valid.' };
  }

  if (required) return { ok: false, error: 'Kunci alat (X-Device-Key) wajib disertakan.' };
  return { ok: true, authenticated: false };
}

export function readCookie(req: Request, name: string): string | null {
  const header = req.headers.get('cookie');
  if (!header) return null;
  for (const part of header.split(';')) {
    const [rawKey, ...rest] = part.trim().split('=');
    if (rawKey === name) return decodeURIComponent(rest.join('='));
  }
  return null;
}

export const sessionCookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: 'strict' as const,
  path: '/',
  maxAge: SESSION_MAX_AGE_SECONDS,
};
