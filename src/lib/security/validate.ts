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

/** Batas wajar telemetri dari ESP32 (perbaikan audit #3). */
export const SENSOR_LIMITS = {
  adc: { min: 0, max: 4095 }, // ADC 12-bit ESP32
  voltage: { min: 0, max: 5 },
  sensorPpm: { min: 0, max: 10000 },
} as const;

export interface SensorInput {
  adc_raw: number;
  tegangan: number;
  ppm_raw: number;
  ppm_stabil: number;
  status_pompa: boolean;
  dosing_started: boolean;
  dosing_completed: boolean;
}

function pick(body: Record<string, unknown>, keys: string[]): unknown {
  for (const k of keys) {
    if (body[k] !== undefined) return body[k];
  }
  return undefined;
}

/** Validasi telemetri dari ESP32 (mendukung nama field camelCase firmware & snake_case). */
export function parseSensorInput(body: Record<string, unknown>): SensorInput {
  const errors: string[] = [];

  const num = (keys: string[], range: Range, label: string): number => {
    const value = pick(body, keys);
    if (value === undefined) {
      errors.push(`${label} wajib diisi.`);
      return 0;
    }
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      errors.push(`${label} harus berupa angka.`);
      return 0;
    }
    if (value < range.min || value > range.max) {
      errors.push(`${label} di luar rentang wajar (${range.min}–${range.max}).`);
      return 0;
    }
    return value;
  };

  const bool = (keys: string[], label: string): boolean => {
    const value = pick(body, keys);
    if (value === undefined) return false;
    if (typeof value !== 'boolean') {
      errors.push(`${label} harus true atau false.`);
      return false;
    }
    return value;
  };

  const adc_raw = num(['adcRaw', 'adc_raw'], SENSOR_LIMITS.adc, 'adcRaw');
  const tegangan = num(['teganganRaw', 'tegangan'], SENSOR_LIMITS.voltage, 'teganganRaw');
  const ppm_raw = num(['ppmRaw', 'ppm_raw'], SENSOR_LIMITS.sensorPpm, 'ppmRaw');
  const ppm_stabil = num(['ppmStabil', 'ppmFiltered', 'ppm_stabil'], SENSOR_LIMITS.sensorPpm, 'ppmStabil');
  const status_pompa = bool(['pompaAktif', 'status_pompa'], 'pompaAktif');
  const dosing_started = bool(['dosingStarted', 'dosing_started'], 'dosingStarted');
  const dosing_completed = bool(['dosingCompleted', 'dosing_completed'], 'dosingCompleted');

  if (!Number.isInteger(adc_raw)) errors.push('adcRaw harus bilangan bulat.');

  if (errors.length > 0) {
    throw new HttpError(400, 'Data sensor tidak valid.', errors);
  }

  return { adc_raw, tegangan, ppm_raw, ppm_stabil, status_pompa, dosing_started, dosing_completed };
}

/** Parameter ?limit= pada /api/history: bilangan bulat 1–100, default 25. */
export function parseHistoryLimit(raw: string | null): number {
  if (raw === null || raw === '') return 25;
  const value = Number(raw);
  if (!Number.isInteger(value) || value < 1) {
    throw new HttpError(400, 'Parameter limit harus bilangan bulat ≥ 1.');
  }
  return Math.min(value, 100);
}
