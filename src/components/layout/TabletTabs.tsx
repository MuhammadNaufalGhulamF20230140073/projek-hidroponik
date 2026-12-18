'use client';

import React from 'react';
import { NAV_ITEMS, type TabId } from './navItems';

interface TabletTabsProps {
  activeTab: TabId;
  onSelect: (tab: TabId) => void;
  manualWarning?: boolean;
}

/** Navigasi utama di tablet (768–1023px): tab segmented menempel di bawah header. */
export function TabletTabs({ activeTab, onSelect, manualWarning = false }: TabletTabsProps) {
  return (
    <div className="sticky top-[calc(3.5rem+env(safe-area-inset-top))] z-20 hidden border-b border-zinc-200/80 bg-white/90 px-5 py-2 backdrop-blur-md supports-[backdrop-filter]:bg-white/75 md:block lg:hidden">
      <nav aria-label="Navigasi utama" className="grid grid-cols-3 gap-1 rounded-xl bg-zinc-100 p-1">
        {NAV_ITEMS.map(({ id, short, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelect(id)}
              aria-current={active ? 'page' : undefined}
              className={`relative inline-flex h-9 items-center justify-center gap-2 rounded-lg text-sm font-medium transition cursor-pointer ${
                active
                  ? 'bg-white text-brand-800 shadow-sm ring-1 ring-zinc-900/5'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              <Icon className="h-4 w-4" />
              {short}
              {id === 'control' && manualWarning && <span className="h-1.5 w-1.5 rounded-full bg-danger-600" />}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
