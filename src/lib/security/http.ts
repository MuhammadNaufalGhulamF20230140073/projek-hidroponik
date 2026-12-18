import { NextResponse } from 'next/server';
import { unstable_rethrow } from 'next/navigation';

/** Error yang aman ditampilkan ke klien (pesan validasi, bukan detail internal). */
export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
    public details?: string[]
  ) {
    super(message);
  }
}

export function jsonError(status: number, error: string, details?: string[]) {
  return NextResponse.json(
    { success: false, error, ...(details && details.length > 0 ? { details } : {}) },
    { status }
  );
}

/**
 * Ubah error apa pun menjadi respons JSON.
 * HttpError → pesan aslinya. Error internal Next → diteruskan. Error lain → dicatat di log server, klien hanya menerima pesan umum.
 */
export function handleRouteError(error: unknown, context: string, publicMessage: string) {
  // Error milik Next.js sendiri (mis. sinyal "jalankan saat ada request") diteruskan ke Next,
  // bukan dicatat sebagai error aplikasi (perbaikan audit ulang R8).
  unstable_rethrow(error);
  if (error instanceof HttpError) {
    return jsonError(error.status, error.message, error.details);
  }
  console.error(`[${context}]`, error);
  return jsonError(500, publicMessage);
}

/** Baca body JSON berupa objek. JSON rusak / bukan objek → 400, bukan 500. */
export async function readJsonObject(req: Request, maxBytes = 4096): Promise<Record<string, unknown>> {
  const contentType = req.headers.get('content-type') || '';
  if (!contentType.toLowerCase().includes('application/json')) {
    throw new HttpError(415, 'Content-Type harus application/json.');
  }

  const text = await req.text();
  if (text.length > maxBytes) {
    throw new HttpError(413, 'Ukuran data terlalu besar.');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new HttpError(400, 'Format JSON tidak valid.');
  }

  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new HttpError(400, 'Body harus berupa objek JSON.');
  }
  return parsed as Record<string, unknown>;
}

/**
 * Perlindungan CSRF untuk request dari browser:
 * jika header Origin ada, host-nya wajib sama dengan host server.
 * (Ditambah cookie SameSite=Strict dan wajib application/json.)
 */
export function assertSameOrigin(req: Request) {
  const origin = req.headers.get('origin');
  if (!origin) return;

  const host = req.headers.get('x-forwarded-host') || req.headers.get('host');
  let originHost: string;
  try {
    originHost = new URL(origin).host;
  } catch {
    throw new HttpError(403, 'Origin request tidak valid.');
  }
  if (!host || originHost !== host) {
    throw new HttpError(403, 'Request lintas situs ditolak.');
  }
}

export function getClientIp(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  return req.headers.get('x-real-ip') || 'unknown';
}
