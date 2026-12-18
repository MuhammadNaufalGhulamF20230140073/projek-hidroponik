'use client';

import React from 'react';
import { Menu, RefreshCw, LogIn, LogOut, Timer } from 'lucide-react';
import {
  LOGO_SRC,
  getNavItem,
  getConnectionState,
  formatCooldown,
  type TabId,
  type CooldownSummary,
} from './navItems';

interface AppHeaderProps {
  activeTab: TabId;
  isOnline: boolean;
  serverProblem: boolean;
  cooldown: CooldownSummary;
  adminAuthConfigured: boolean;
  isAdmin: boolean;
  isRefreshing: boolean;
  onOpenMenu: () => void;
  onStatusClick: () => void;
  onAdminClick: () => void;
  onRefresh: () => void;
}

const STATUS_STYLE = {
  online: {
    pill: 'bg-emerald-50 text-emerald-900 ring-emerald-600/20',
    dot: 'bg-emerald-500',
    long: 'Alat terhubung',
    short: 'Online',
  },
  offline: {
    pill: 'bg-rose-50 text-rose-900 ring-rose-600/30 hover:bg-rose-100',
    dot: 'bg-rose-500',
    long: 'Terputus · cek alat',
    short: 'Offline',
  },
  server: {
    pill: 'bg-amber-50 text-amber-950 ring-amber-600/30 hover:bg-amber-100',
    dot: 'bg-amber-500',
    long: 'Server bermasalah',
    short: 'Server',
  },
} as const;

export function AppHeader({
  activeTab,
  isOnline,
  serverProblem,
  cooldown,
  adminAuthConfigured,
  isAdmin,
  isRefreshing,
  onOpenMenu,
  onStatusClick,
  onAdminClick,
  onRefresh,
}: AppHeaderProps) {
  const page = getNavItem(activeTab);
  const conn = getConnectionState(isOnline, serverProblem);
  const status = STATUS_STYLE[conn];

  return (
    <header className="sticky top-0 z-30 pt-safe border-b border-zinc-200/80 bg-white/90 backdrop-blur-md supports-[backdrop-filter]:bg-white/75">
      <div className="flex h-14 items-center gap-2 px-3 sm:gap-3 sm:px-5 lg:h-16 lg:px-8">
        {/* Kiri: tombol menu (HP & tablet) + logo + judul halaman */}
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label="Buka menu"
          className="-ml-1 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-zinc-700 transition hover:bg-zinc-100 active:scale-95 lg:hidden cursor-pointer"
        >
          <Menu className="h-5 w-5" />
        </button>

        <img
          src={LOGO_SRC}
          alt=""
          aria-hidden="true"
          className="h-8 w-8 shrink-0 rounded-lg object-cover ring-1 ring-zinc-900/10 lg:hidden"
        />

        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[15px] font-semibold leading-tight tracking-tight text-zinc-950 lg:text-lg">
            {page.title}
          </h1>
          <p className="truncate text-[11px] leading-tight text-zinc-500 lg:text-xs">
            <span className="lg:hidden">Bagasi Hidroponik</span>
            <span className="hidden lg:inline">{page.desc}</span>
          </p>
        </div>

        {/* Kanan: jeda (tablet+), status, admin (tablet+), perbarui */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {cooldown.enabled !== false ? (
            <span
              className={`hidden md:inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium tabular-nums ring-1 ring-inset ${
                cooldown.is_in_cooldown
                  ? 'bg-amber-50 text-amber-900 ring-amber-600/25'
                  : 'bg-zinc-50 text-zinc-600 ring-zinc-900/10'
              }`}
              title="Jeda antar penyalaan pompa otomatis"
            >
              <Timer className="h-3.5 w-3.5" />
              {cooldown.is_in_cooldown ? `Jeda ${formatCooldown(cooldown.remaining_seconds)}` : 'Jeda siap'}
            </span>
          ) : (
            <span className="hidden md:inline-flex items-center gap-1.5 rounded-lg bg-sky-50 px-2.5 py-1.5 text-xs font-medium text-sky-800 ring-1 ring-inset ring-sky-600/20">
              <Timer className="h-3.5 w-3.5" />
              Bebas jeda
            </span>
          )}

          <button
            type="button"
            onClick={onStatusClick}
            disabled={conn === 'online'}
            title={
              conn === 'server'
                ? 'Server/database gagal dibaca. Klik untuk mencoba lagi'
                : conn === 'online'
                  ? 'Alat fisik ESP32 terhubung aktif'
                  : 'Alat terputus. Klik untuk panduan periksa alat fisik'
            }
            className={`inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold ring-1 ring-inset transition active:scale-95 disabled:active:scale-100 disabled:cursor-default cursor-pointer ${status.pill}`}
          >
            <span className="relative flex h-2 w-2">
              {conn === 'online' && (
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
              )}
              <span className={`relative inline-flex h-2 w-2 rounded-full ${status.dot}`} />
            </span>
            <span className="sm:hidden">{status.short}</span>
            <span className="hidden sm:inline">{status.long}</span>
          </button>

          {adminAuthConfigured && (
            <button
              type="button"
              onClick={onAdminClick}
              aria-label={isAdmin ? 'Keluar dari mode admin' : 'Masuk sebagai admin'}
              title={isAdmin ? 'Anda masuk sebagai admin. Klik untuk keluar.' : 'Mode pelihat. Klik untuk masuk sebagai admin.'}
              className={`hidden md:inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold ring-1 ring-inset transition active:scale-95 cursor-pointer ${
                isAdmin
                  ? 'bg-brand-50 text-brand-800 ring-brand-700/20 hover:bg-brand-100'
                  : 'bg-white text-zinc-800 ring-zinc-900/15 hover:bg-zinc-50'
              }`}
            >
              {isAdmin ? <LogOut className="h-3.5 w-3.5" /> : <LogIn className="h-3.5 w-3.5" />}
              {isAdmin ? 'Admin · Keluar' : 'Masuk'}
            </button>
          )}

          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            aria-label="Segarkan data sensor"
            title="Perbarui data"
            className="inline-flex h-9 w-9 items-center justify-center gap-1.5 rounded-lg bg-white text-zinc-700 ring-1 ring-inset ring-zinc-900/15 transition hover:bg-zinc-50 active:scale-95 disabled:opacity-60 lg:w-auto lg:px-3 cursor-pointer"
          >
            <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span className="hidden text-xs font-semibold lg:inline">{isRefreshing ? 'Memuat…' : 'Perbarui'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
