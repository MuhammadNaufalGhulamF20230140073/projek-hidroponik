'use client';

import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import type { TabId, CooldownSummary } from './layout/navItems';
import { BrandBlock, NavList, StatusCard, AccountRow } from './layout/NavPanel';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  activeTab: TabId;
  setActiveTab: (tab: TabId) => void;
  isOnline?: boolean;
  /** true = server/database gagal dibaca (R4): status alat tidak diketahui */
  serverProblem?: boolean;
  cooldown: CooldownSummary;
  manualWarning?: boolean;
  adminAuthConfigured: boolean;
  isAdmin: boolean;
  onAdminClick: () => void;
  onStatusClick: () => void;
  onRefresh: () => void;
  isRefreshing: boolean;
}

/**
 * Drawer menu untuk HP & tablet (< 1024px). Di desktop diganti DesktopSidebar.
 * Berisi menu halaman, status alat + jeda, dan akun admin.
 */
export function Sidebar({
  isOpen,
  onClose,
  activeTab,
  setActiveTab,
  isOnline = true,
  serverProblem = false,
  cooldown,
  manualWarning = false,
  adminAuthConfigured,
  isAdmin,
  onAdminClick,
  onStatusClick,
  onRefresh,
  isRefreshing,
}: SidebarProps) {
  const closeRef = useRef<HTMLButtonElement>(null);

  // Escape untuk menutup + fokus awal ke tombol tutup
  useEffect(() => {
    if (!isOpen) return;
    closeRef.current?.focus();
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Kunci scroll halaman di belakang drawer
  useEffect(() => {
    if (!isOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const run = (fn: () => void) => () => {
    onClose();
    fn();
  };

  return (
    <div className="fixed inset-0 z-50 lg:hidden">
      <div className="absolute inset-0 bg-zinc-950/40 backdrop-blur-[2px] animate-fade-in" onClick={onClose} aria-hidden="true" />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        className="absolute inset-y-0 left-0 flex w-[19rem] max-w-[86vw] flex-col bg-gradient-to-b from-brand-700 via-brand-800 to-brand-950 text-white shadow-2xl ring-1 ring-white/10 animate-slide-in-left pt-safe pb-safe"
      >
        <div className="flex items-center justify-between gap-2 border-b border-white/10 px-4 py-4">
          <BrandBlock />
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Tutup menu"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white/70 transition hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto overscroll-contain px-3 pb-4">
          <NavList
            activeTab={activeTab}
            onSelect={(tab) => {
              onClose();
              setActiveTab(tab);
            }}
            manualWarning={manualWarning}
          />
          <StatusCard
            isOnline={isOnline}
            serverProblem={serverProblem}
            cooldown={cooldown}
            onStatusClick={run(onStatusClick)}
          />
        </div>

        <div className="border-t border-white/10 px-3 py-3">
          <AccountRow
            adminAuthConfigured={adminAuthConfigured}
            isAdmin={isAdmin}
            onAdminClick={run(onAdminClick)}
            onRefresh={onRefresh}
            isRefreshing={isRefreshing}
          />
          <p className="px-3 pt-3 text-[11px] text-white/50">&copy; 2026 Bagasi Hidroponik</p>
        </div>
      </aside>
    </div>
  );
}
