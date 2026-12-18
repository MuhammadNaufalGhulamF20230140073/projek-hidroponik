import { HttpError } from './http';

/**
 * Batas nilai pengaturan pompa (perbaikan audit #2 & #6).
 * HARUS sama dengan batas di form web: src/components/control/PumpControlPanel.tsx
 */
export const CONTROL_LIMITS = {
  ppm: { min: 100, max: 1500 },
  ppmMinGap: 50,
  cooldownMinutes: { min: 1, max: 1440 }, // 1 menit – 24 jam
  maxCycles: { min: 1, max: 10 },
} as const;

type Range = { min: number; max: number };

function readNumber(
  body: Record<string, unknown>,
  key: string,
  range: Range,
  errors: string[],
  opts: { integer?: boolean } = {}
): number | undefined {
  if (body[key] === undefined) return undefined;
  const value = body[key];
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    errors.push(`${key} harus berupa angka.`);
    return undefined;
  }
  if (opts.integer && !Number.isInteger(value)) {
    errors.push(`${key} harus bilangan bulat.`);
    return undefined;
  }
  if (value < range.min || value > range.max) {
    errors.push(`${key} harus di antara ${range.min} dan ${range.max}.`);
    return undefined;
  }
  return value;
}

function readBoolean(body: Record<string, unknown>, key: string, errors: string[]): boolean | undefined {
  if (body[key] === undefined) return undefined;
  if (typeof body[key] !== 'boolean') {
    errors.push(`${key} harus true atau false.`);
    return undefined;
  }
  return body[key] as boolean;
}

export interface ControlInput {
  mode?: 'auto' | 'manual';
  state?: boolean;
  target_ppm_min?: number;
  target_ppm_max?: number;
  cooldown_minutes?: number;
  cooldown_enabled?: boolean;
  cooldown_max_cycles?: number;
  reset_cooldown?: boolean;
}

/**
 * Validasi body POST /api/control.
 * `current` dipakai untuk mengecek selisih min/max walau hanya salah satu yang dikirim.
 */
export function parseControlInput(
  body: Record<string, unknown>,
  current: { pump_mode: 'auto' | 'manual'; target_ppm_min: number; target_ppm_max: number }
): ControlInput {
  const errors: string[] = [];
  const input: ControlInput = {};

  if (body.mode !== undefined) {
    if (body.mode === 'auto' || body.mode === 'manual') input.mode = body.mode;
    else errors.push("mode harus 'auto' atau 'manual'.");
  }

  input.state = readBoolean(body, 'state', errors);
  input.cooldown_enabled = readBoolean(body, 'cooldown_enabled', errors);
  input.reset_cooldown = readBoolean(body, 'reset_cooldown', errors);
  input.target_ppm_min = readNumber(body, 'target_ppm_min', CONTROL_LIMITS.ppm, errors);
  input.target_ppm_max = readNumber(body, 'target_ppm_max', CONTROL_LIMITS.ppm, errors);
  input.cooldown_minutes = readNumber(body, 'cooldown_minutes', CONTROL_LIMITS.cooldownMinutes, errors, { integer: true });
  input.cooldown_max_cycles = readNumber(body, 'cooldown_max_cycles', CONTROL_LIMITS.maxCycles, errors, { integer: true });

  const nextMin = input.target_ppm_min ?? current.target_ppm_min;
  const nextMax = input.target_ppm_max ?? current.target_ppm_max;
  if (
    (input.target_ppm_min !== undefined || input.target_ppm_max !== undefined) &&
    nextMax - nextMin < CONTROL_LIMITS.ppmMinGap
  ) {
    errors.push(`target_ppm_max harus lebih besar dari target_ppm_min minimal ${CONTROL_LIMITS.ppmMinGap} PPM.`);
  }

  // Pompa hanya boleh dinyalakan lewat saklar web saat mode manual
  if (input.state === true) {
    const willBeManual = input.mode === 'manual' || (input.mode === undefined && current.pump_mode === 'manual');
    if (!willBeManual) errors.push('Pompa hanya bisa dinyalakan dari web pada mode manual.');
  }

  if (errors.length > 0) {
    throw new HttpError(400, 'Data pengaturan tidak valid.', errors);
  }

  // Buang kunci undefined agar tidak menimpa nilai lama
  return Object.fromEntries(Object.entries(input).filter(([, v]) => v !== undefined)) as ControlInput;
}
