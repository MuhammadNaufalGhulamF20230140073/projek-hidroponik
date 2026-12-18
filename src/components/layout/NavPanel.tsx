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
        className="h-10 w-10 shrink-0 rounded-xl object-cover ring-1 ring-zinc-900/10"
      />
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold tracking-tight text-zinc-950">Bagasi Hidroponik</p>
        <p className="truncate text-xs text-zinc-500">Sistem nutrisi otomatis</p>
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
      <p className="px-3 pb-2 text-[11px] font-medium uppercase tracking-wider text-zinc-400">Menu</p>
      <ul className="space-y-1">
        {NAV_ITEMS.map(({ id, title, desc, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <li key={id}>
              <button
                type="button"
                onClick={() => onSelect(id)}
                aria-current={active ? 'page' : undefined}
                className={`group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition cursor-pointer ${
                  active ? 'bg-brand-50 text-brand-900' : 'text-zinc-700 hover:bg-zinc-100'
                }`}
              >
                {active && <span className="absolute inset-y-2 left-0 w-1 rounded-r-full bg-brand-700" />}
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition ${
                    active ? 'bg-brand-700 text-white' : 'bg-zinc-100 text-zinc-600 group-hover:bg-white'
                  }`}
                >
                  <Icon className="h-[18px] w-[18px]" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5 truncate text-sm font-medium">
                    {title}
                    {id === 'control' && manualWarning && (
                      <span className="rounded bg-danger-100 px-1.5 py-px text-[10px] font-semibold text-danger-700">Manual</span>
                    )}
                  </span>
                  <span className={`block truncate text-xs ${active ? 'text-brand-800/80' : 'text-zinc-500'}`}>{desc}</span>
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
  online: { title: 'Alat terhubung', desc: 'ESP32 mengirim data', dot: 'bg-brand-700', box: 'bg-brand-50/80 ring-brand-700/20' },
  offline: { title: 'Alat terputus', desc: 'Ketuk untuk panduan cek alat', dot: 'bg-danger-600', box: 'bg-danger-50 ring-danger-600/25 hover:bg-danger-100/70' },
  server: { title: 'Server bermasalah', desc: 'Ketuk untuk mencoba lagi', dot: 'bg-accent-400', box: 'bg-accent-50 ring-accent-500/35 hover:bg-accent-100/70' },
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
      <p className="px-3 text-[11px] font-medium uppercase tracking-wider text-zinc-400">Status</p>
      <button
        type="button"
        onClick={onStatusClick}
        disabled={conn === 'online'}
        className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left ring-1 ring-inset transition disabled:cursor-default cursor-pointer ${c.box}`}
      >
        <span className="relative flex h-2.5 w-2.5 shrink-0">
          {conn === 'online' && (
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand-500 opacity-60" />
          )}
          <span className={`relative inline-flex h-2.5 w-2.5 rounded-full ${c.dot}`} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium text-zinc-900">{c.title}</span>
          <span className="block truncate text-xs text-zinc-500">{c.desc}</span>
        </span>
        {conn !== 'online' && <ChevronRight className="h-4 w-4 shrink-0 text-zinc-400" />}
      </button>
      <div className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-zinc-700">
        <Timer className="h-4 w-4 shrink-0 text-zinc-400" />
        <span className="flex-1 tabular-nums">{jedaText}</span>
        {cooldown.enabled !== false && (
          <span className="text-xs tabular-nums text-zinc-500">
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
        <div className="flex items-center gap-3 rounded-xl bg-zinc-50 px-3 py-2.5 ring-1 ring-inset ring-zinc-900/5">
          <span
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
              isAdmin ? 'bg-brand-100 text-brand-800' : 'bg-zinc-200 text-zinc-600'
            }`}
          >
            {isAdmin ? <ShieldCheck className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium text-zinc-900">{isAdmin ? 'Admin' : 'Pelihat'}</span>
            <span className="block truncate text-xs text-zinc-500">
              {isAdmin ? 'Bisa mengubah pompa' : 'Hanya melihat data'}
            </span>
          </span>
          <button
            type="button"
            onClick={onAdminClick}
            className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition active:scale-95 cursor-pointer ${
              isAdmin
                ? 'bg-white text-zinc-700 ring-1 ring-inset ring-zinc-900/15 hover:bg-zinc-100'
                : 'bg-brand-700 text-white hover:bg-brand-800'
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
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-zinc-700 transition hover:bg-zinc-100 disabled:opacity-60 cursor-pointer"
        >
          <RefreshCw className={`h-4 w-4 text-zinc-400 ${isRefreshing ? 'animate-spin' : ''}`} />
          {isRefreshing ? 'Memuat data…' : 'Perbarui data'}
        </button>
      )}
    </div>
  );
}
