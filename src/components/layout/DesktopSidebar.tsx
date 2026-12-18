'use client';

import React from 'react';
import type { TabId, CooldownSummary } from './navItems';
import { BrandBlock, NavList, StatusCard, AccountRow } from './NavPanel';

interface DesktopSidebarProps {
  activeTab: TabId;
  onSelect: (tab: TabId) => void;
  manualWarning: boolean;
  isOnline: boolean;
  serverProblem: boolean;
  cooldown: CooldownSummary;
  onStatusClick: () => void;
  adminAuthConfigured: boolean;
  isAdmin: boolean;
  onAdminClick: () => void;
}

/** Sidebar tetap untuk desktop (≥ 1024px). */
export function DesktopSidebar({
  activeTab,
  onSelect,
  manualWarning,
  isOnline,
  serverProblem,
  cooldown,
  onStatusClick,
  adminAuthConfigured,
  isAdmin,
  onAdminClick,
}: DesktopSidebarProps) {
  return (
    <aside
      aria-label="Sidebar"
      className="sticky top-0 hidden h-screen w-[264px] shrink-0 flex-col border-r border-brand-900 bg-gradient-to-b from-brand-700 via-brand-800 to-brand-950 text-white shadow-xl lg:flex"
    >
      <div className="flex h-16 items-center border-b border-white/10 px-5">
        <BrandBlock />
      </div>

      <div className="flex-1 space-y-7 overflow-y-auto px-3 py-5">
        <NavList activeTab={activeTab} onSelect={onSelect} manualWarning={manualWarning} />
        <StatusCard
          isOnline={isOnline}
          serverProblem={serverProblem}
          cooldown={cooldown}
          onStatusClick={onStatusClick}
        />
      </div>

      <div className="border-t border-white/10 px-3 py-3">
        <AccountRow adminAuthConfigured={adminAuthConfigured} isAdmin={isAdmin} onAdminClick={onAdminClick} />
        <p className="px-3 pt-3 text-[11px] text-white/50">&copy; 2026 Bagasi Hidroponik · IoT Dashboard</p>
      </div>
    </aside>
  );
}
