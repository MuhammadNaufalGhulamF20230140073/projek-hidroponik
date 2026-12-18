'use client';

import React from 'react';
import { NAV_ITEMS, type TabId } from './navItems';

interface BottomNavProps {
  activeTab: TabId;
  onSelect: (tab: TabId) => void;
  /** Titik merah kecil di menu Pompa saat mode manual aktif */
  manualWarning?: boolean;
}

/** Navigasi utama di HP (< 768px): bilah bawah, mudah dijangkau jempol. */
export function BottomNav({ activeTab, onSelect, manualWarning = false }: BottomNavProps) {
  return (
    <nav
      aria-label="Navigasi utama"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-zinc-200/80 bg-white/95 pb-safe backdrop-blur-md supports-[backdrop-filter]:bg-white/80 md:hidden"
    >
      <ul className="mx-auto grid max-w-md grid-cols-3">
        {NAV_ITEMS.map(({ id, short, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <li key={id}>
              <button
                type="button"
                onClick={() => onSelect(id)}
                aria-current={active ? 'page' : undefined}
                className="group flex h-16 w-full flex-col items-center justify-center gap-1 text-[11px] font-medium transition active:scale-95 cursor-pointer"
              >
                <span
                  className={`relative flex h-8 w-14 items-center justify-center rounded-full transition-colors duration-200 ${
                    active ? 'bg-brand-100 text-brand-800' : 'text-zinc-500 group-hover:text-zinc-800'
                  }`}
                >
                  <Icon className="h-5 w-5" strokeWidth={active ? 2.25 : 1.75} />
                  {id === 'control' && manualWarning && (
                    <span className="absolute right-3 top-1 h-2 w-2 rounded-full bg-danger-600 ring-2 ring-white" />
                  )}
                </span>
                <span className={active ? 'font-semibold text-brand-800' : 'text-zinc-500'}>{short}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
