'use client';

import React from 'react';
import { LogIn, LogOut, ShieldCheck, Eye, Timer, RefreshCw, ChevronRight } from 'lucide-react';
import {
  LOGO_SRC,
  NAV_ITEMS,
  getConnectionState,
  formatCooldown,
  type TabId,
  type CooldownSummary,
} from './navItems';

/* Bagian-bagian yang dipakai bersama oleh drawer (HP/tablet) dan sidebar desktop. */

export function BrandBlock() {
  return (
    <div className="flex items-center gap-3 min-w-0">
      <img
        src={LOGO_SRC}
        alt="Logo Bagasi Hidroponik"
        className="h-10 w-10 shrink-0 rounded-xl object-cover ring-2 ring-accent-400/80 shadow-sm"
      />
      <div className="min-w-0">
        <p className="truncate text-sm font-bold tracking-tight text-white">Bagasi Hidroponik</p>
        <p className="truncate text-xs font-medium text-accent-400">Sistem nutrisi otomatis</p>
      </div>
    </div>
  );
}

export function NavList({
  activeTab,
  onSelect,
  manualWarning = false,
}: {
  activeTab: TabId;
  onSelect: (tab: TabId) => void;
  manualWarning?: boolean;
}) {
  return (
    <nav aria-label="Menu halaman">
      <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-white/50">Menu</p>
      <ul className="space-y-1.5">
        {NAV_ITEMS.map(({ id, title, desc, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <li key={id}>
              <button
                type="button"
                onClick={() => onSelect(id)}
                aria-current={active ? 'page' : undefined}
                className={`group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition cursor-pointer ${
                  active
                    ? 'bg-white/15 text-white ring-1 ring-accent-400/50 shadow-sm'
                    : 'text-white/80 hover:bg-white/10 hover:text-white'
                }`}
              >
                {active && <span className="absolute inset-y-2 left-0 w-1 rounded-r-full bg-accent-400" />}
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition ${
                    active
                      ? 'bg-accent-400 text-brand-950 shadow-xs'
                      : 'bg-white/10 text-white/80 group-hover:bg-white/15 group-hover:text-white'
                  }`}
                >
                  <Icon className="h-[18px] w-[18px]" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5 truncate text-sm font-semibold">
                    {title}
                    {id === 'control' && manualWarning && (
                      <span className="rounded bg-danger-600 px-1.5 py-px text-[10px] font-bold text-white">Manual</span>
                    )}
                  </span>
                  <span className={`block truncate text-xs ${active ? 'text-white/80' : 'text-white/55'}`}>{desc}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

const CONN_COPY = {
  online: { title: 'Alat terhubung', desc: 'ESP32 mengirim data', dot: 'bg-accent-400', box: 'bg-white/10 ring-white/15' },
  offline: { title: 'Alat terputus', desc: 'Ketuk untuk panduan cek alat', dot: 'bg-danger-300', box: 'bg-danger-600/35 ring-danger-300/40 hover:bg-danger-600/50' },
  server: { title: 'Server bermasalah', desc: 'Ketuk untuk mencoba lagi', dot: 'bg-accent-400', box: 'bg-accent-400/20 ring-accent-400/40 hover:bg-accent-400/30' },
} as const;

export function StatusCard({
  isOnline,
  serverProblem,
  cooldown,
  onStatusClick,
}: {
  isOnline: boolean;
  serverProblem: boolean;
  cooldown: CooldownSummary;
  onStatusClick: () => void;
}) {
  const conn = getConnectionState(isOnline, serverProblem);
  const c = CONN_COPY[conn];
  const jedaText =
    cooldown.enabled === false
      ? 'Bebas jeda'
      : cooldown.is_in_cooldown
        ? `Jeda ${formatCooldown(cooldown.remaining_seconds)}`
        : 'Jeda siap';

  return (
    <div className="space-y-2">
      <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-white/50">Status</p>
      <button
        type="button"
        onClick={onStatusClick}
        disabled={conn === 'online'}
        className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left ring-1 ring-inset transition disabled:cursor-default cursor-pointer ${c.box}`}
      >
        <span className="relative flex h-2.5 w-2.5 shrink-0">
          {conn === 'online' && (
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent-400 opacity-75" />
          )}
          <span className={`relative inline-flex h-2.5 w-2.5 rounded-full ${c.dot}`} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-white">{c.title}</span>
          <span className="block truncate text-xs text-white/70">{c.desc}</span>
        </span>
        {conn !== 'online' && <ChevronRight className="h-4 w-4 shrink-0 text-white/60" />}
      </button>
      <div className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-white/85">
        <Timer className="h-4 w-4 shrink-0 text-accent-400" />
        <span className="flex-1 tabular-nums">{jedaText}</span>
        {cooldown.enabled !== false && (
          <span className="text-xs font-medium tabular-nums text-white/70">
            Nyala {cooldown.current_cycles ?? 0}/{cooldown.max_cycles ?? 1}×
          </span>
        )}
      </div>
    </div>
  );
}

export function AccountRow({
  adminAuthConfigured,
  isAdmin,
  onAdminClick,
  onRefresh,
  isRefreshing,
}: {
  adminAuthConfigured: boolean;
  isAdmin: boolean;
  onAdminClick: () => void;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}) {
  return (
    <div className="space-y-2">
      {adminAuthConfigured && (
        <div className="flex items-center gap-3 rounded-xl bg-white/10 px-3 py-2.5 ring-1 ring-inset ring-white/10">
          <span
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
              isAdmin ? 'bg-accent-400 text-brand-950' : 'bg-white/15 text-white/80'
            }`}
          >
            {isAdmin ? <ShieldCheck className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold text-white">{isAdmin ? 'Admin' : 'Pelihat'}</span>
            <span className="block truncate text-xs text-white/65">
              {isAdmin ? 'Bisa mengubah pompa' : 'Hanya melihat data'}
            </span>
          </span>
          <button
            type="button"
            onClick={onAdminClick}
            className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-xs font-bold transition active:scale-95 cursor-pointer ${
              isAdmin
                ? 'bg-white/15 text-white ring-1 ring-inset ring-white/25 hover:bg-white/25'
                : 'bg-accent-400 text-brand-950 hover:bg-accent-300 shadow-xs'
            }`}
          >
            {isAdmin ? <LogOut className="h-3.5 w-3.5" /> : <LogIn className="h-3.5 w-3.5" />}
            {isAdmin ? 'Keluar' : 'Masuk'}
          </button>
        </div>
      )}
      {onRefresh && (
        <button
          type="button"
          onClick={onRefresh}
          disabled={isRefreshing}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-white/85 transition hover:bg-white/10 hover:text-white disabled:opacity-60 cursor-pointer"
        >
          <RefreshCw className={`h-4 w-4 text-accent-400 ${isRefreshing ? 'animate-spin' : ''}`} />
          {isRefreshing ? 'Memuat data…' : 'Perbarui data'}
        </button>
      )}
    </div>
  );
}
