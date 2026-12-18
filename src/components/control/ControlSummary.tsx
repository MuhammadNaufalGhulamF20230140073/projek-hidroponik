'use client';

import React from 'react';
import { Droplets, Gauge, Power, Timer } from 'lucide-react';
import { formatCooldown, type CooldownSummary } from '@/components/layout/navItems';

interface ControlSummaryProps {
  hasData: boolean;
  ppm: number;
  targetMin: number;
  targetMax: number;
  isManualMode: boolean;
  isPumpActive: boolean;
  cooldown: CooldownSummary;
}

/**
 * Ringkasan kondisi (hanya tampilan) di samping panel pompa pada desktop,
 * agar kadar nutrisi tetap terlihat saat mengatur target.
 */
export function ControlSummary({
  hasData,
  ppm,
  targetMin,
  targetMax,
  isManualMode,
  isPumpActive,
  cooldown,
}: ControlSummaryProps) {
  const inRange = hasData && ppm >= targetMin && ppm <= targetMax;
  const low = hasData && ppm < targetMin;
  // Posisi titik PPM pada skala 0.5×min .. 1.5×max
  const scaleMin = Math.max(0, targetMin * 0.5);
  const scaleMax = targetMax * 1.5;
  const pct = (v: number) => Math.min(100, Math.max(0, ((v - scaleMin) / (scaleMax - scaleMin || 1)) * 100));

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-zinc-900">
          <Droplets className="h-4 w-4 text-brand-700" />
          Kadar nutrisi saat ini
        </h2>
        <div className="mt-3 flex items-baseline gap-2">
          <span className="font-mono text-4xl font-bold tabular-nums tracking-tight text-zinc-950">
            {hasData ? ppm.toFixed(1) : '—'}
          </span>
          <span className="text-sm font-medium text-zinc-500">PPM</span>
        </div>
        <p
          className={`mt-1 text-xs font-medium ${
            !hasData ? 'text-zinc-500' : inRange ? 'text-emerald-700' : low ? 'text-amber-700' : 'text-rose-700'
          }`}
        >
          {!hasData ? 'Menunggu data alat' : inRange ? 'Dalam rentang target' : low ? 'Di bawah target' : 'Di atas target'}
        </p>

        {/* Skala target */}
        <div className="mt-4">
          <div className="relative h-2 rounded-full bg-zinc-100">
            <div
              className="absolute inset-y-0 rounded-full bg-emerald-200"
              style={{ left: `${pct(targetMin)}%`, right: `${100 - pct(targetMax)}%` }}
            />
            {hasData && (
              <div
                className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-brand-700 shadow"
                style={{ left: `${pct(ppm)}%` }}
              />
            )}
          </div>
          <div className="mt-2 flex justify-between text-[11px] tabular-nums text-zinc-500">
            <span>Min {targetMin}</span>
            <span>Max {targetMax}</span>
          </div>
        </div>
      </section>

      <section className="divide-y divide-zinc-100 rounded-2xl border border-zinc-200 bg-white shadow-xs">
        <div className="flex items-center gap-3 px-5 py-3.5">
          <Gauge className="h-4 w-4 text-zinc-400" />
          <span className="flex-1 text-sm text-zinc-600">Mode</span>
          <span
            className={`rounded-md px-2 py-0.5 text-xs font-semibold ${
              isManualMode ? 'bg-amber-100 text-amber-900' : 'bg-brand-50 text-brand-800'
            }`}
          >
            {isManualMode ? 'Manual' : 'Otomatis'}
          </span>
        </div>
        <div className="flex items-center gap-3 px-5 py-3.5">
          <Power className="h-4 w-4 text-zinc-400" />
          <span className="flex-1 text-sm text-zinc-600">Pompa</span>
          <span className={`flex items-center gap-1.5 text-xs font-semibold ${isPumpActive ? 'text-emerald-700' : 'text-zinc-600'}`}>
            <span className={`h-2 w-2 rounded-full ${isPumpActive ? 'bg-emerald-500' : 'bg-zinc-300'}`} />
            {isPumpActive ? 'Menyala' : 'Standby'}
          </span>
        </div>
        <div className="flex items-center gap-3 px-5 py-3.5">
          <Timer className="h-4 w-4 text-zinc-400" />
          <span className="flex-1 text-sm text-zinc-600">Jeda</span>
          <span className="text-xs font-semibold tabular-nums text-zinc-800">
            {cooldown.enabled === false
              ? 'Bebas jeda'
              : cooldown.is_in_cooldown
                ? formatCooldown(cooldown.remaining_seconds)
                : 'Siap'}
          </span>
        </div>
      </section>
    </div>
  );
}
