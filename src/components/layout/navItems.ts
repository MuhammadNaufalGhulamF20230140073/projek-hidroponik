import { Droplets, History, Sliders, type LucideIcon } from 'lucide-react';

export type TabId = 'dashboard' | 'control' | 'history';

export interface NavItem {
  id: TabId;
  /** Label pendek untuk bilah bawah & tab */
  short: string;
  /** Judul halaman di header */
  title: string;
  /** Penjelasan singkat halaman */
  desc: string;
  icon: LucideIcon;
}

export const NAV_ITEMS: NavItem[] = [
  {
    id: 'dashboard',
    short: 'Ringkasan',
    title: 'Ringkasan Nutrisi',
    desc: 'Kadar nutrisi & kondisi pompa',
    icon: Droplets,
  },
  {
    id: 'control',
    short: 'Pompa',
    title: 'Pengaturan Pompa',
    desc: 'Saklar listrik & batas takaran',
    icon: Sliders,
  },
  {
    id: 'history',
    short: 'Riwayat',
    title: 'Riwayat Sensor',
    desc: 'Catatan rekam riwayat sensor',
    icon: History,
  },
];

export const LOGO_SRC = '/Bagas%20Hidrponik.jpg';

export function getNavItem(id: TabId): NavItem {
  return NAV_ITEMS.find((item) => item.id === id) ?? NAV_ITEMS[0];
}

/** Status koneksi yang sama dipakai header, drawer, dan sidebar */
export type ConnectionState = 'server' | 'online' | 'offline';

export function getConnectionState(isOnline: boolean, serverProblem: boolean): ConnectionState {
  if (serverProblem) return 'server';
  return isOnline ? 'online' : 'offline';
}

export interface CooldownSummary {
  enabled?: boolean;
  is_in_cooldown: boolean;
  remaining_seconds: number;
  max_cycles?: number;
  current_cycles?: number;
}

export function formatCooldown(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = (seconds % 60).toString().padStart(2, '0');
  return `${m}m ${s}s`;
}
