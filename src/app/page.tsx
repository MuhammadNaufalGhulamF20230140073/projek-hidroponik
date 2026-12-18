'use client';

import React, { useEffect, useState, useCallback, useRef } from 'react';
import { Sidebar } from '@/components/Sidebar';
import { AppHeader } from '@/components/layout/AppHeader';
import { BottomNav } from '@/components/layout/BottomNav';
import { TabletTabs } from '@/components/layout/TabletTabs';
import { DesktopSidebar } from '@/components/layout/DesktopSidebar';
import { StatusBanner } from '@/components/dashboard/StatusBanner';
import { SensorChart } from '@/components/dashboard/SensorChart';
import { PumpControlPanel } from '@/components/control/PumpControlPanel';
import { CalibrationInfo } from '@/components/control/CalibrationInfo';
import { ControlSummary } from '@/components/control/ControlSummary';
import { Database, Cpu, X, Droplets, CheckCircle2 } from 'lucide-react';
import { SystemControl } from '@/lib/types/hidroponik';
import { ManualSafetyAlertModal } from '@/components/control/ManualSafetyAlertModal';
import { UnsavedChangesModal } from '@/components/control/UnsavedChangesModal';
import { DeviceOfflineModal } from '@/components/control/DeviceOfflineModal';
import { AdminLoginModal } from '@/components/control/AdminLoginModal';

interface LogItem {
  packet_id: string;
  timestamp: string;
  adc_raw: number;
  voltage: string;
  ppm_raw: number;
  ppm_filtered: number;
  relay: string;
  is_active: boolean;
}

interface CooldownInfo {
  enabled?: boolean;
  is_in_cooldown: boolean;
  remaining_seconds: number;
  remaining_minutes: number;
  max_cycles?: number;
  current_cycles?: number;
}


const SERVER_PROBLEM_MESSAGE =
  'Server / database sedang bermasalah, jadi status alat belum bisa dipastikan. Coba lagi beberapa saat.';

function formatShortTimestamp(tsRaw: unknown): string {
  if (!tsRaw) return '-';
  const parsed = new Date(String(tsRaw));
  if (Number.isNaN(parsed.getTime())) return String(tsRaw);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const hh = String(parsed.getHours()).padStart(2, '0');
  const mm = String(parsed.getMinutes()).padStart(2, '0');
  const ss = String(parsed.getSeconds()).padStart(2, '0');
  return `${parsed.getDate()} ${months[parsed.getMonth()]}, ${hh}:${mm}.${ss}`;
}

// Riwayat kosong dari server = tabel kosong (dulu kembali ke log contoh palsu, audit #11)
function normalizeLogs(rawData: unknown): LogItem[] {
  if (!Array.isArray(rawData) || rawData.length === 0) {
    return [];
  }

  const mapped = rawData.map((row: Record<string, unknown>, idx: number) => {
    const packetIdRaw = row.packet_id ?? row.id ?? rawData.length - idx;
    const packet_id = String(packetIdRaw).startsWith('#')
      ? String(packetIdRaw)
      : `#${packetIdRaw}`;

    const timestamp = formatShortTimestamp(row.timestamp ?? row.created_at ?? '');
    const adc_raw = Number(row.adc_raw ?? row.adcRaw ?? 0);

    const rawVolt = row.voltage ?? row.tegangan ?? row.teganganRaw ?? 0;
    const voltageNum = Number(rawVolt);
    const voltage =
      typeof rawVolt === 'string' && rawVolt.includes('V')
        ? rawVolt
        : `${Number.isFinite(voltageNum) ? voltageNum.toFixed(3) : '0.000'} V`;

    const ppm_raw = Number(row.ppm_raw ?? row.ppmRaw ?? 0);
    const ppm_filtered = Number(
      row.ppm_filtered ?? row.ppm_stabil ?? row.ppmStabil ?? row.ppm ?? ppm_raw
    );

    const is_active =
      typeof row.is_active === 'boolean'
        ? row.is_active
        : typeof row.status_pompa === 'boolean'
          ? row.status_pompa
          : typeof row.pompaAktif === 'boolean'
            ? row.pompaAktif
            : typeof row.pump_state === 'boolean'
              ? row.pump_state
              : String(row.relay ?? '').toUpperCase() === 'MENYALA' ||
                String(row.relay ?? '').toUpperCase() === 'ON' ||
                row.relay === true;

    const relay =
      typeof row.relay === 'string' && row.relay.trim() !== ''
        ? row.relay.toUpperCase()
        : is_active
          ? 'MENYALA'
          : 'MATI';

    const sortTime = row.created_at || row.timestamp
      ? new Date(String(row.created_at || row.timestamp)).getTime()
      : 0;
    const sortId = Number(row.id ?? 0);

    return {
      packet_id,
      timestamp,
      adc_raw: Number.isFinite(adc_raw) ? adc_raw : 0,
      voltage,
      ppm_raw: Number.isFinite(ppm_raw) ? ppm_raw : 0,
      ppm_filtered: Number.isFinite(ppm_filtered) ? ppm_filtered : 0,
      relay,
      is_active,
      _sortTime: Number.isNaN(sortTime) ? 0 : sortTime,
      _sortId: Number.isNaN(sortId) ? 0 : sortId,
    };
  });

  // Urutkan selalu dari data terbaru ke data yang lama (Newest First)
  return mapped.sort((a, b) => {
    if (b._sortTime !== a._sortTime) {
      return b._sortTime - a._sortTime;
    }
    return b._sortId - a._sortId;
  });
}

export default function DashboardPage() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'control' | 'history'>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isInitializingDb, setIsInitializingDb] = useState(false);
  const [dbInitMessage, setDbInitMessage] = useState<string | null>(null);

  // State untuk Pop-up Alert Keselamatan Mode Manual saat Pindah Menu
  const [pendingTargetTab, setPendingTargetTab] = useState<'dashboard' | 'control' | 'history' | null>(null);
  const [showManualAlert, setShowManualAlert] = useState(false);
  const [isSwitchingAuto, setIsSwitchingAuto] = useState(false);

  // State untuk Pop-up Alert Perubahan Pengaturan Pompa yang Belum Disimpan
  const [isConfigDirty, setIsConfigDirty] = useState(false);
  const [showUnsavedAlert, setShowUnsavedAlert] = useState(false);
  const [isSavingConfigFromAlert, setIsSavingConfigFromAlert] = useState(false);
  const pumpControlSaveRef = useRef<(() => Promise<boolean>) | null>(null);
  const pumpControlDiscardRef = useRef<(() => void) | null>(null);

  // State untuk Pop-up Peringatan Alat Fisik Offline (Semua fitur terkunci)
  const [showOfflineModal, setShowOfflineModal] = useState(false);
  // State untuk Toast Notifikasi "Device Sudah Normal" saat koneksi pulih
  const [showDeviceNormalToast, setShowDeviceNormalToast] = useState(false);
  // true jika server/database gagal dibaca (perbaikan audit ulang R4). Status alat tidak diketahui,
  // jadi web TIDAK menampilkan "alat offline, periksa alat fisik" — yang bermasalah server-nya.
  const [serverProblem, setServerProblem] = useState(false);
  const prevIsOnlineRef = useRef(false);
  const isFirstMountRef = useRef(true);

  // Mode PELIHAT vs ADMIN (perbaikan audit #2):
  // pengunjung tanpa login hanya bisa melihat; mengubah pompa & pengaturan wajib login admin.
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminAuthConfigured, setAdminAuthConfigured] = useState(true);
  const [showLoginModal, setShowLoginModal] = useState(false);
  // Tanpa ADMIN_PASSWORD (mode simulasi lokal) server tidak mengunci, jadi web juga tidak
  const canEdit = isAdmin || !adminAuthConfigured;

  useEffect(() => {
    fetch('/api/auth/session', { cache: 'no-store' })
      .then((res) => res.json())
      .then((data) => {
        setIsAdmin(Boolean(data.authenticated));
        setAdminAuthConfigured(data.configured !== false);
      })
      .catch(() => setIsAdmin(false));
  }, []);

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } finally {
      setIsAdmin(false);
    }
  };

  // Mencegah race-condition polling background menimpa state transisi user (anti-kedut)
  const lastControlUpdateRef = useRef<number>(0);
  // true selama satu putaran polling masih berjalan (cegah request menumpuk, audit #12)
  const pollInFlightRef = useRef(false);

  // true jika web menyimpan pompa ON (mode manual) tetapi alat melaporkan pompa MATI:
  // artinya pengaman ESP32 mematikan pompa (batas 10 menit / koneksi putus / alat baru menyala)
  const [pumpStoppedByDevice, setPumpStoppedByDevice] = useState(false);

  // Angka sensor bernilai 0 sampai data asli pertama datang (hasData = true).
  // Selama hasData = false, kartu menampilkan "—" (dulu angka contoh 630,5 PPM, audit #11).
  const [telemetry, setTelemetry] = useState({
    hasData: false,
    ppmStabil: 0,
    ppmRaw: 0,
    voltage: 0,
    adcRaw: 0,
    temperature: 25.0, // suhu acuan kalibrasi (bukan bacaan sensor)
    actualPumpActive: false,
    isOnline: false,
    lastSeenSeconds: 9999,
  });

  const [cooldown, setCooldown] = useState<CooldownInfo>({
    is_in_cooldown: false,
    remaining_seconds: 0,
    remaining_minutes: 0,
  });

  const [controlState, setControlState] = useState<SystemControl>({
    id: 'default',
    pump_mode: 'auto',
    pump_state: false,
    target_ppm_min: 560,
    target_ppm_max: 840,
    cooldown_minutes: 60,
  });

  const [logs, setLogs] = useState<LogItem[]>([]);

  const syncAllData = useCallback(async (showSpinner = false) => {
    if (showSpinner) setIsRefreshing(true);
    let deviceOnline = false;
    let seenSeconds = 9999;
    try {
      // /api/control tidak ikut di-poll: jawaban /api/sensor sudah berisi data kontrol
      // yang sama (keduanya membaca getSystemControl) — hemat 1 request per putaran (audit #12)
      const [sensorRes, historyRes] = await Promise.all([
        fetch('/api/sensor', { cache: 'no-store' }),
        fetch('/api/history?limit=25', { cache: 'no-store' }),
      ]);

      const sensorData = sensorRes.ok ? await sensorRes.json() : null;
      const historyData = historyRes.ok ? await historyRes.json() : null;

      const isRecentlyUpdated = Date.now() - lastControlUpdateRef.current < 3500;

      setServerProblem(!sensorData?.success);

      if (sensorData?.success) {
        deviceOnline = Boolean(sensorData.is_online);
        seenSeconds =
          typeof sensorData.last_seen_seconds === 'number'
            ? sensorData.last_seen_seconds
            : 9999;

        if (sensorData.cooldown) {
          setCooldown({
            enabled: Boolean(sensorData.cooldown.enabled !== false),
            is_in_cooldown: Boolean(sensorData.cooldown.is_in_cooldown),
            remaining_seconds: Number(sensorData.cooldown.remaining_seconds || 0),
            remaining_minutes: Number(sensorData.cooldown.remaining_minutes || 0),
            max_cycles: Number(sensorData.cooldown.max_cycles ?? 1),
            current_cycles: Number(sensorData.cooldown.current_cycles ?? 0),
          });
        }

        // Jangan menimpa state jika user baru saja klik tombol dalam 3.5 detik (mencegah flickering)
        if (sensorData.control && !isRecentlyUpdated) {
          setControlState((prev) => ({ ...prev, ...sensorData.control }));
        }

        if (sensorData.data) {
          const d = sensorData.data as Record<string, unknown>;
          const parsedPpmStabil = Number(d.ppm_stabil ?? d.ppmStabil ?? d.ppm_filtered);
          const parsedPpmRaw = Number(d.ppm_raw ?? d.ppmRaw);
          const parsedVoltage = Number(d.tegangan ?? d.teganganRaw ?? d.voltage);
          const parsedAdcRaw = Number(d.adc_raw ?? d.adcRaw);
          const nextPumpActive = Boolean(
            d.status_pompa ?? d.pompaAktif ?? d.pump_state ?? false
          );

          setTelemetry((prev) => ({
            ...prev,
            hasData: prev.hasData || Number.isFinite(parsedPpmStabil),
            ppmStabil: Number.isFinite(parsedPpmStabil) ? parsedPpmStabil : prev.ppmStabil,
            ppmRaw: Number.isFinite(parsedPpmRaw) ? parsedPpmRaw : prev.ppmRaw,
            voltage: Number.isFinite(parsedVoltage) ? parsedVoltage : prev.voltage,
            adcRaw: Number.isFinite(parsedAdcRaw) ? parsedAdcRaw : prev.adcRaw,
            actualPumpActive: isRecentlyUpdated ? prev.actualPumpActive : nextPumpActive,
            isOnline: deviceOnline,
            lastSeenSeconds: seenSeconds,
          }));
        } else {
          setTelemetry((prev) => ({
            ...prev,
            isOnline: deviceOnline,
            lastSeenSeconds: seenSeconds,
          }));
        }
      } else {
        setTelemetry((prev) => ({
          ...prev,
          isOnline: false,
        }));
      }

      if (historyData?.success && Array.isArray(historyData.data)) {
        setLogs(normalizeLogs(historyData.data));
      }

      // Deteksi pompa manual yang dimatikan pengaman alat.
      // /api/history berisi status pompa ASLI dari alat (urutan terbaru dulu), sedangkan
      // /api/sensor di mode manual menampilkan status saklar web.
      const serverControl = sensorData?.success ? sensorData.control : null;
      const realLogs: Array<Record<string, unknown>> =
        historyData?.success && Array.isArray(historyData.data) ? historyData.data : [];
      const twoLatestOff =
        realLogs.length >= 2 &&
        realLogs[0]?.status_pompa === false &&
        realLogs[1]?.status_pompa === false;
      setPumpStoppedByDevice(
        Boolean(
          deviceOnline &&
            serverControl?.pump_mode === 'manual' &&
            serverControl?.pump_state === true &&
            twoLatestOff &&
            Date.now() - lastControlUpdateRef.current > 8000
        )
      );
    } catch {
      // Server tidak bisa dihubungi sama sekali (internet pengguna / server mati)
      setServerProblem(true);
      setTelemetry((prev) => ({
        ...prev,
        isOnline: false,
      }));
    } finally {
      if (showSpinner) setIsRefreshing(false);
    }
    return deviceOnline;
  }, []);

  // Deteksi pemulihan koneksi alat dari offline -> online untuk memunculkan notifikasi dan menutup pop-up
  useEffect(() => {
    if (isFirstMountRef.current) {
      isFirstMountRef.current = false;
      prevIsOnlineRef.current = telemetry.isOnline;
      return;
    }
    if (!prevIsOnlineRef.current && telemetry.isOnline) {
      setShowDeviceNormalToast(true);
      setShowOfflineModal(false);
    }
    prevIsOnlineRef.current = telemetry.isOnline;
  }, [telemetry.isOnline]);

  // Auto-dismiss toast "Device Sudah Normal" setelah 4.5 detik
  useEffect(() => {
    if (!showDeviceNormalToast) return;
    const timer = setTimeout(() => {
      setShowDeviceNormalToast(false);
    }, 4500);
    return () => clearTimeout(timer);
  }, [showDeviceNormalToast]);

  // Polling loop adaptif: 2 detik saat mode manual agar sat-set seketika, 3.5 detik saat auto.
  // Hemat (audit #12): berhenti saat tab tidak dilihat, langsung segarkan saat tab dibuka lagi,
  // dan lewati putaran bila putaran sebelumnya belum selesai (request tidak menumpuk).
  useEffect(() => {
    const tick = async () => {
      if (pollInFlightRef.current || document.visibilityState === 'hidden') return;
      pollInFlightRef.current = true;
      try {
        await syncAllData(false);
      } finally {
        pollInFlightRef.current = false;
      }
    };

    tick();
    const intervalMs = controlState.pump_mode === 'manual' ? 2000 : 3500;
    const interval = setInterval(tick, intervalMs);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') tick();
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [syncAllData, controlState.pump_mode]);

  // Realtime countdown local ticker: mengurangi 1 detik per detik agar timer countdown berjalan mulus (misal: 1m 22s -> 1m 21s)
  useEffect(() => {
    if (!cooldown.is_in_cooldown || cooldown.remaining_seconds <= 0) return;

    const timer = setInterval(() => {
      setCooldown((prev) => {
        if (!prev.is_in_cooldown || prev.remaining_seconds <= 1) {
          return {
            ...prev,
            is_in_cooldown: false,
            remaining_seconds: 0,
            remaining_minutes: 0,
            current_cycles: 0, // Reset tampilan siklus ke 0 saat timer cooldown selesai
          };
        }
        const nextSec = prev.remaining_seconds - 1;
        return {
          ...prev,
          is_in_cooldown: true,
          remaining_seconds: nextSec,
          remaining_minutes: Math.ceil(nextSec / 60),
        };
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [cooldown.is_in_cooldown, cooldown.remaining_seconds > 0]);

  const handleInitDatabase = async () => {
    setIsInitializingDb(true);
    setDbInitMessage(null);
    try {
      // Hanya admin (server menolak pelihat dengan 401)
      const res = await fetch('/api/init-db', { method: 'POST', cache: 'no-store' });
      const data = await res.json();
      if (res.status === 401) {
        setIsAdmin(false);
        setShowLoginModal(true);
        setDbInitMessage(data.error || 'Silakan masuk sebagai admin terlebih dahulu.');
      } else if (res.ok && data.success) {
        setDbInitMessage(data.message || 'Skema database berhasil diinisialisasi.');
        await syncAllData(true);
      } else {
        setDbInitMessage(data.error || 'Gagal menginisialisasi database.');
      }
    } catch {
      setDbInitMessage('Gagal menghubungi endpoint /api/init-db.');
    } finally {
      setIsInitializingDb(false);
    }
  };

  const handleUpdateControl = async (params: {
    mode?: 'auto' | 'manual';
    state?: boolean;
    target_ppm_min?: number;
    target_ppm_max?: number;
    cooldown_minutes?: number;
    cooldown_enabled?: boolean;
    cooldown_max_cycles?: number;
    reset_cooldown?: boolean;
  }) => {
    // Mode pelihat: semua perubahan wajib login admin dulu
    if (!canEdit) {
      setShowLoginModal(true);
      throw new Error('Mode pelihat: silakan masuk sebagai admin untuk mengubah pompa & pengaturan.');
    }

    // Kunci aksi kontrol jika alat fisik offline, KECUALI aksi pengaman (mematikan pompa /
    // kembali ke otomatis). Perintah MATI tetap disimpan agar dijalankan saat alat tersambung lagi.
    const isSafetyOffAction =
      params.state === false &&
      Object.keys(params).every((key) => key === 'mode' || key === 'state');
    if (!telemetry.isOnline && !isSafetyOffAction) {
      if (serverProblem) throw new Error(SERVER_PROBLEM_MESSAGE);
      setShowOfflineModal(true);
      throw new Error('Alat fisik hidroponik tidak terhubung (offline). Tolong periksa alat fisik.');
    }

    lastControlUpdateRef.current = Date.now();

    const previousState = controlState;
    const optimisticState: SystemControl = {
      ...controlState,
      ...(params.mode !== undefined && { pump_mode: params.mode }),
      ...(params.state !== undefined && { pump_state: params.state }),
      ...(params.target_ppm_min !== undefined && { target_ppm_min: params.target_ppm_min }),
      ...(params.target_ppm_max !== undefined && { target_ppm_max: params.target_ppm_max }),
      ...(params.cooldown_minutes !== undefined && { cooldown_minutes: params.cooldown_minutes }),
      ...(params.cooldown_enabled !== undefined && { cooldown_enabled: params.cooldown_enabled }),
      ...(params.cooldown_max_cycles !== undefined && { cooldown_max_cycles: params.cooldown_max_cycles }),
    };

    setControlState(optimisticState);

    try {
      const res = await fetch('/api/control', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });
      const data = await res.json();

      // Sesi login habis / belum login: kembalikan tampilan & minta login
      if (res.status === 401) {
        setControlState(previousState);
        setIsAdmin(false);
        setShowLoginModal(true);
        throw new Error(data.error || 'Sesi login berakhir. Silakan masuk kembali.');
      }

      if (res.ok && data.success && data.control) {
        setControlState((prev) => ({ ...prev, ...data.control }));
        setTelemetry((prev) => ({
          ...prev,
          actualPumpActive: Boolean(data.control.pump_state),
        }));
        if (data.control.cooldown_enabled !== undefined) {
          setCooldown((prev) => ({
            ...prev,
            enabled: Boolean(data.control.cooldown_enabled !== false),
            max_cycles: Number(data.control.cooldown_max_cycles ?? prev.max_cycles ?? 1),
            current_cycles: Number(data.control.cycle_count ?? prev.current_cycles ?? 0),
          }));
        }

        // Tidak lagi menambah baris log buatan saat klik ON/OFF (audit #11):
        // riwayat hanya berisi data asli dari alat, yang muncul sendiri lewat polling.
        return data.control;
      } else {
        setControlState(previousState);
        const detail = Array.isArray(data.details) && data.details.length > 0 ? ` (${data.details.join(' ')})` : '';
        throw new Error((data.error || 'Gagal memperbarui konfigurasi') + detail);
      }
    } catch (err) {
      console.error('handleUpdateControl error:', err);
      throw err;
    }
  };

  const isManualMode = controlState.pump_mode === 'manual';
  const isPumpActive = isManualMode
    ? Boolean(controlState.pump_state) && !pumpStoppedByDevice
    : telemetry.actualPumpActive;

  // Pencegahan jika user menutup/reload tab browser saat pompa manual sedang aktif ON atau ada editan belum disimpan
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      // Pelihat tidak bisa mengubah apa pun, jadi tidak perlu diperingatkan
      if (!canEdit) return;
      if (isManualMode && isPumpActive) {
        e.preventDefault();
        e.returnValue = 'Pompa masih menyala dalam mode manual!';
        return e.returnValue;
      }
      if (isConfigDirty) {
        e.preventDefault();
        e.returnValue = 'Ada perubahan pengaturan pompa yang belum disimpan!';
        return e.returnValue;
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [canEdit, isManualMode, isPumpActive, isConfigDirty]);

  const getTargetTabName = (tab: 'dashboard' | 'control' | 'history' | null) => {
    if (tab === 'dashboard') return 'Ringkasan Nutrisi Air';
    if (tab === 'history') return 'Riwayat Data Sensor';
    return 'Pengaturan Pompa';
  };

  const handleSelectTab = (tab: 'dashboard' | 'control' | 'history') => {
    setMobileMenuOpen(false);

    // 1. Jika sedang berada di tab control dan ada perubahan pengaturan yang belum disimpan:
    if (activeTab === 'control' && tab !== 'control' && isConfigDirty) {
      setPendingTargetTab(tab);
      setShowUnsavedAlert(true);
      return;
    }

    // 2. Jika user masuk ke tab kontrol tapi alat fisik offline, kunci fitur dan munculkan pop-up
    if (tab === 'control' && !telemetry.isOnline) {
      setActiveTab('control');
      if (!serverProblem) setShowOfflineModal(true);
      return;
    }

    // 3. Jika sistem saat ini dalam posisi MANUAL dan ADMIN berpindah ke tab lain (dashboard atau history).
    //    Pelihat tidak diberi peringatan ini karena memang tidak bisa mengubah pompa.
    if (tab !== 'control' && isManualMode && canEdit) {
      setPendingTargetTab(tab);
      setShowManualAlert(true);
      return;
    }

    setActiveTab(tab);
  };

  const handleCancelUnsavedAlert = () => {
    setShowUnsavedAlert(false);
    setPendingTargetTab(null);
    setActiveTab('control'); // Tetap di menu kontrol pompa
  };

  const handleSaveUnsavedAndLeave = async () => {
    if (pumpControlSaveRef.current) {
      setIsSavingConfigFromAlert(true);
      try {
        const success = await pumpControlSaveRef.current();
        if (success) {
          setShowUnsavedAlert(false);
          setIsConfigDirty(false);
          if (pendingTargetTab) {
            // Setelah simpan, jika mode masih manual dan user mau pindah ke dashboard/history:
            if (isManualMode) {
              setShowManualAlert(true);
            } else {
              setActiveTab(pendingTargetTab);
              setPendingTargetTab(null);
            }
          }
        }
      } finally {
        setIsSavingConfigFromAlert(false);
      }
    } else {
      setShowUnsavedAlert(false);
      setIsConfigDirty(false);
      if (pendingTargetTab) {
        setActiveTab(pendingTargetTab);
        setPendingTargetTab(null);
      }
    }
  };

  const handleDiscardUnsavedAndLeave = () => {
    if (pumpControlDiscardRef.current) {
      pumpControlDiscardRef.current();
    }
    setShowUnsavedAlert(false);
    setIsConfigDirty(false);
    if (pendingTargetTab) {
      if (isManualMode) {
        setShowManualAlert(true);
      } else {
        setActiveTab(pendingTargetTab);
        setPendingTargetTab(null);
      }
    }
  };

  const handleCancelManualAlert = () => {
    setShowManualAlert(false);
    setPendingTargetTab(null);
    setActiveTab('control'); // Tetap di tab kontrol
  };

  const handleConfirmLeaveManual = () => {
    if (pendingTargetTab) {
      setActiveTab(pendingTargetTab);
    }
    setShowManualAlert(false);
    setPendingTargetTab(null);
  };

  const handleSwitchToAutoAndLeave = async () => {
    setIsSwitchingAuto(true);
    try {
      // Matikan saklar dan ubah mode ke otomatis demi keselamatan tanaman & alat
      await handleUpdateControl({
        mode: 'auto',
        state: false,
      });
      if (pendingTargetTab) {
        setActiveTab(pendingTargetTab);
      }
      setShowManualAlert(false);
      setPendingTargetTab(null);
    } catch (err: unknown) {
      alert(`Gagal mengamankan sistem: ${(err instanceof Error && err.message) || 'Terjadi kesalahan sistem'}`);
    } finally {
      setIsSwitchingAuto(false);
    }
  };

  // Dipakai bersama oleh header, drawer, dan sidebar desktop
  const handleStatusClick = () => {
    if (serverProblem) syncAllData(true);
    else if (!telemetry.isOnline) setShowOfflineModal(true);
  };
  const handleAdminClick = () => (isAdmin ? handleLogout() : setShowLoginModal(true));

  const rawDelta = (telemetry.ppmStabil - telemetry.ppmRaw).toFixed(1);
  // Tampilkan "—" untuk angka sensor sebelum data asli pertama datang (audit #11)
  const showValue = (text: string) => (telemetry.hasData ? text : '—');

  return (
    <div className="flex min-h-screen bg-zinc-100 text-zinc-950 font-sans">
      {/* Pop-up Alert Peringatan Keselamatan jika Meninggalkan Mode Manual */}
      <ManualSafetyAlertModal
        isOpen={showManualAlert}
        isPumpOn={isPumpActive}
        targetTabName={getTargetTabName(pendingTargetTab)}
        onCancel={handleCancelManualAlert}
        onConfirmLeave={handleConfirmLeaveManual}
        onSwitchToAutoAndLeave={handleSwitchToAutoAndLeave}
        isProcessing={isSwitchingAuto}
      />

      {/* Pop-up Alert Perubahan Pengaturan Pompa Belum Disimpan */}
      <UnsavedChangesModal
        isOpen={showUnsavedAlert}
        onSaveAndLeave={handleSaveUnsavedAndLeave}
        onDiscardAndLeave={handleDiscardUnsavedAndLeave}
        onCancel={handleCancelUnsavedAlert}
        isSaving={isSavingConfigFromAlert}
      />

      {/* Pop-up Login Admin (mode pelihat → admin) */}
      <AdminLoginModal
        isOpen={showLoginModal}
        onClose={() => setShowLoginModal(false)}
        onSuccess={() => {
          setIsAdmin(true);
          setShowLoginModal(false);
        }}
      />

      {/* Pop-up Alert Jika Alat Fisik Offline (Semua fitur kontrol dikunci) */}
      <DeviceOfflineModal
        isOpen={showOfflineModal}
        onClose={() => setShowOfflineModal(false)}
        onCheckConnection={() => syncAllData(true)}
        isChecking={isRefreshing}
        isOnline={telemetry.isOnline}
        lastSeenSeconds={telemetry.lastSeenSeconds}
        onDeviceRestored={() => {
          setShowDeviceNormalToast(true);
        }}
      />

      {/* Toast Notifikasi Device Sudah Normal */}
      {showDeviceNormalToast && (
        <div className="fixed top-4 right-3 sm:right-6 z-50 flex items-center gap-3 p-3.5 sm:px-4 sm:py-3 rounded-2xl border-2 border-brand-700 bg-white text-zinc-950 shadow-2xl ring-4 ring-brand-700/10 font-sans text-xs animate-in slide-in-from-top-4 fade-in duration-200">
          <div className="p-1.5 rounded-xl bg-brand-100 text-brand-700 shrink-0">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <div className="pr-2">
            <div className="font-extrabold text-brand-950 flex items-center gap-1.5">
              <span>Device Sudah Normal!</span>
              <span className="text-[10px] uppercase font-mono font-bold px-1.5 py-0.2 bg-brand-100 text-brand-800 rounded">Online</span>
            </div>
            <p className="text-[11px] text-zinc-600 font-medium mt-0.5">
              Alat fisik ESP32 telah terhubung kembali. Semua fitur kontrol siap digunakan.
            </p>
          </div>
          <button
            onClick={() => setShowDeviceNormalToast(false)}
            aria-label="Tutup notifikasi"
            className="p-1 rounded-lg text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 transition cursor-pointer ml-auto"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Drawer menu HP & tablet (dibuka dari tombol ☰ di header) */}
      <Sidebar
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        activeTab={activeTab}
        setActiveTab={handleSelectTab}
        isOnline={telemetry.isOnline}
        serverProblem={serverProblem}
        cooldown={cooldown}
        manualWarning={isManualMode}
        adminAuthConfigured={adminAuthConfigured}
        isAdmin={isAdmin}
        onAdminClick={handleAdminClick}
        onStatusClick={handleStatusClick}
        onRefresh={() => syncAllData(true)}
        isRefreshing={isRefreshing}
      />

      {/* Sidebar tetap desktop (≥ 1024px) */}
      <DesktopSidebar
        activeTab={activeTab}
        onSelect={handleSelectTab}
        manualWarning={isManualMode}
        isOnline={telemetry.isOnline}
        serverProblem={serverProblem}
        cooldown={cooldown}
        onStatusClick={handleStatusClick}
        adminAuthConfigured={adminAuthConfigured}
        isAdmin={isAdmin}
        onAdminClick={handleAdminClick}
      />

      <main className="flex-1 flex flex-col min-w-0 pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:pb-12">
        <AppHeader
          activeTab={activeTab}
          isOnline={telemetry.isOnline}
          serverProblem={serverProblem}
          cooldown={cooldown}
          adminAuthConfigured={adminAuthConfigured}
          isAdmin={isAdmin}
          isRefreshing={isRefreshing}
          onOpenMenu={() => setMobileMenuOpen(true)}
          onStatusClick={handleStatusClick}
          onAdminClick={handleAdminClick}
          onRefresh={() => syncAllData(true)}
        />

        {/* Navigasi utama tablet (768–1023px) */}
        <TabletTabs activeTab={activeTab} onSelect={handleSelectTab} manualWarning={isManualMode} />

        {/* Banner Server/Database Bermasalah (perbaikan audit ulang R4) */}
        {serverProblem && (
          <div role="alert" className="px-3 sm:px-6 py-2 text-xs font-mono font-bold flex flex-wrap items-center justify-between gap-2 border-b shadow-2xs bg-accent-50 text-accent-950 border-accent-400">
            <span className="min-w-0">
              ⚠️ SERVER / DATABASE BERMASALAH — data terbaru tidak bisa dibaca. Ini belum tentu berarti alat mati;
              angka &amp; riwayat yang tampil adalah data terakhir yang berhasil dibaca.
            </span>
            <button
              onClick={() => syncAllData(true)}
              disabled={isRefreshing}
              className="px-2.5 py-1 rounded-lg bg-accent-400 hover:bg-accent-500 text-accent-950 text-[10px] font-bold cursor-pointer shadow-xs transition disabled:opacity-60 shrink-0"
            >
              {isRefreshing ? 'Mencoba...' : 'Coba Lagi'}
            </button>
          </div>
        )}

        {/* Banner Peringatan jika Sedang Berada di Luar Tab Kontrol dalam Mode Manual */}
        {isManualMode && (
          <div className={`px-3 sm:px-6 py-2 text-xs font-mono font-bold flex flex-wrap items-center justify-between gap-2 border-b shadow-2xs transition-colors duration-200 ${
            isPumpActive 
              ? 'bg-danger-100 text-danger-950 border-danger-600' 
              : 'bg-accent-50 text-accent-950 border-accent-400'
          }`}>
            <div className="flex items-center gap-2 min-w-0">
              <span className={`h-2.5 w-2.5 rounded-full shrink-0 ${
                isPumpActive ? 'bg-danger-600 animate-ping' : 'bg-accent-400'
              }`} />
              <span className="truncate">
                {isPumpActive 
                  ? '⚠️ BAHAYA: POMPA MENYALA DALAM MODE MANUAL (ON)' 
                  : '⚠️ PERINGATAN: SAKLAR POMPA DALAM MODE MANUAL'}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => handleUpdateControl({ mode: 'auto', state: false })}
                className="px-2.5 py-1 rounded-lg bg-brand-700 hover:bg-brand-800 text-white text-[10px] font-bold cursor-pointer shadow-xs transition"
              >
                Ubah ke Otomatis
              </button>
            </div>
          </div>
        )}

        {/* Konten Utama */}
        <div className="w-full max-w-7xl mx-auto p-3 sm:p-5 lg:px-8 lg:py-7 space-y-3.5 sm:space-y-5 lg:space-y-6">
          {/* TAB 1: TELEMETRY OVERVIEW */}
          {activeTab === 'dashboard' && (
            <>
              <div suppressHydrationWarning>
                {telemetry.hasData ? (
                  <StatusBanner
                    ppm={telemetry.ppmStabil}
                    targetMin={controlState.target_ppm_min}
                    targetMax={controlState.target_ppm_max}
                    isCooldown={cooldown.is_in_cooldown}
                    cooldownRemaining={cooldown.remaining_seconds}
                    cooldownEnabled={cooldown.enabled !== false}
                  />
                ) : (
                  <div className="rounded-xl border border-zinc-300 bg-zinc-50 px-4 py-3 text-xs font-mono font-bold text-zinc-800 shadow-xs">
                    Menunggu data pertama dari alat… Angka sensor akan tampil setelah ESP32 mengirim data.
                  </div>
                )}
              </div>

              <div className="grid grid-cols-12 gap-3.5 sm:gap-5 lg:gap-6">
                {/* Kartu 1: Kadar Nutrisi Air (desktop lebar: 7 dari 12 kolom) */}
                <div className="col-span-12 xl:col-span-7 rounded-2xl border border-brand-200/80 border-t-4 border-t-brand-700 bg-gradient-to-br from-brand-50/60 via-white to-accent-50/35 p-3.5 sm:p-5 xl:p-6 shadow-sm hover:shadow-md transition">
                  <div className="flex items-center justify-between gap-2 mb-3 sm:mb-4 border-b border-brand-100 pb-2.5 sm:pb-3">
                    <span className="font-mono text-[11px] sm:text-xs font-black tracking-wider text-brand-950 flex items-center gap-2">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-700 text-white shadow-2xs">
                        <Droplets className="h-4 w-4" />
                      </span>
                      KADAR NUTRISI AIR (TDS)
                    </span>
                    
                    {/* Status Pompa & Jatah/Cooldown di atasnya (Kecil Rapi) */}
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <div className="flex items-center gap-1 font-mono text-[9px] font-bold">
                        {cooldown.enabled !== false ? (
                          <>
                            <span className={`px-1.5 py-0.5 rounded border ${
                              cooldown.is_in_cooldown 
                                ? 'bg-accent-100 text-accent-950 border-accent-400 animate-pulse' 
                                : 'bg-zinc-100 text-zinc-600 border-zinc-200'
                            }`}>
                              {cooldown.is_in_cooldown 
                                ? `⏳ ${Math.floor(cooldown.remaining_seconds / 60)}m ${(cooldown.remaining_seconds % 60).toString().padStart(2, '0')}s` 
                                : '⏱️ JEDA SIAP'}
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-brand-50 text-brand-800 border border-brand-200">
                              NYALA: {cooldown.current_cycles ?? 0}/{cooldown.max_cycles ?? 1}x
                            </span>
                          </>
                        ) : (
                          <span className="px-1.5 py-0.5 rounded bg-accent-50 text-accent-950 border border-accent-300">
                            BEBAS JEDA
                          </span>
                        )}
                      </div>

                      <span className={`shrink-0 rounded px-2 py-0.5 font-mono text-[10px] font-bold border transition-colors duration-300 ${
                        isPumpActive
                          ? 'bg-brand-700 text-white border-brand-800'
                          : 'bg-zinc-100 text-zinc-800 border-zinc-300'
                      }`}>
                        {isPumpActive
                          ? 'POMPA MENYALA'
                          : 'POMPA STANDBY'}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-baseline justify-between gap-2">
                    <div>
                      <span className="font-mono text-3xl sm:text-4xl md:text-5xl font-black text-brand-800">
                        {showValue(telemetry.ppmStabil.toFixed(1))}
                      </span>
                      <span className="ml-1.5 sm:ml-2 font-mono text-xs sm:text-sm font-bold text-brand-700/80">PPM</span>
                    </div>
                    <div className="text-right font-mono text-xs rounded-xl bg-accent-50 border border-accent-300/70 px-2.5 py-1.5">
                      <span className="text-accent-950/70 block text-[10px] font-bold">DATA MENTAH</span>
                      <span className="font-extrabold text-accent-950">{showValue(`${telemetry.ppmRaw.toFixed(1)} ppm`)}</span>
                    </div>
                  </div>
                  <div className="mt-3 sm:mt-4 pt-3 sm:pt-4 border-t border-zinc-200 flex flex-col xs:flex-row xs:justify-between gap-1 font-mono text-xs text-zinc-900 font-bold">
                    <span>
                      STATUS BACAAN: <strong className="text-brand-700">Stabil (Tersaring)</strong>
                    </span>
                    <span>
                      SELISIH FILTER: <strong className="text-zinc-950">{showValue(`${rawDelta} ppm`)}</strong>
                    </span>
                  </div>
                </div>

                {/* Kartu 2: Sinyal Listrik Sensor & Suhu Air (desktop lebar: 5 dari 12 kolom) */}
                <div className="col-span-12 xl:col-span-5 rounded-2xl border border-accent-300/70 border-t-4 border-t-accent-400 bg-gradient-to-br from-accent-50/45 via-white to-brand-50/30 p-3.5 sm:p-5 xl:p-6 shadow-sm hover:shadow-md transition">
                  <div className="flex items-center justify-between gap-2 mb-3 sm:mb-4 border-b border-accent-200/60 pb-2.5 sm:pb-3">
                    <span className="font-mono text-[11px] sm:text-xs font-black tracking-wider text-zinc-900 flex items-center gap-2">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent-400 text-brand-950 shadow-2xs">
                        <Cpu className="h-4 w-4 shrink-0" />
                      </span>
                      SINYAL LISTRIK SENSOR &amp; SUHU
                    </span>
                    <span className="shrink-0 rounded-md bg-brand-700 px-2 py-0.5 font-mono text-[10px] font-bold text-white shadow-2xs">
                      SENSOR AKTIF
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between gap-2">
                    <div>
                      <span className="font-mono text-3xl sm:text-4xl md:text-5xl font-black text-brand-900">
                        {showValue(telemetry.voltage.toFixed(3))}
                      </span>
                      <span className="ml-1.5 sm:ml-2 font-mono text-xs sm:text-sm font-bold text-zinc-800">VOLT</span>
                    </div>
                    <div className="text-right font-mono text-xs">
                      <span className="text-zinc-700 block text-[10px] font-bold">BACAAN SENSOR</span>
                      <span className="font-extrabold text-zinc-950">{showValue(`${telemetry.adcRaw} / 4095`)}</span>
                    </div>
                  </div>
                  <div className="mt-3 sm:mt-4 pt-3 sm:pt-4 border-t border-zinc-200 flex flex-col xs:flex-row xs:justify-between gap-1 font-mono text-xs text-zinc-900 font-bold">
                    <span>
                      SUHU AIR ACUAN: <strong className="text-zinc-950">{telemetry.temperature.toFixed(1)} &deg;C</strong>
                    </span>
                    <span>
                      KONDISI LISTRIK: <strong className="text-brand-700">Normal &amp; Terkalibrasi</strong>
                    </span>
                  </div>
                </div>
              </div>

              {/* Kartu 3: Grafik Perjalanan Nutrisi Air */}
              <div className="rounded-2xl border border-brand-200/70 border-t-4 border-t-brand-700 bg-white p-3.5 sm:p-5 lg:p-6 shadow-sm">
                <div className="mb-3 sm:mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-mono text-xs font-black tracking-wider text-brand-950 uppercase">
                      GRAFIK PERJALANAN NUTRISI AIR
                    </h2>
                    <p className="font-mono text-xs text-zinc-700 mt-0.5 font-bold">
                      Riwayat pergerakan nutrisi &bull; {logs.length} data pemantauan terakhir
                    </p>
                  </div>
                  <span className="rounded-lg bg-brand-50 px-2.5 py-1 font-mono text-[10px] font-bold text-brand-800 ring-1 ring-brand-200">
                    LIVE TELEMETRY
                  </span>
                </div>
                <SensorChart
                  logs={logs}
                  targetMin={Number(controlState.target_ppm_min ?? 560)}
                  targetMax={Number(controlState.target_ppm_max ?? 840)}
                />
              </div>
            </>
          )}

          {/* TAB 2: PENGATURAN & SAKLAR POMPA */}
          {activeTab === 'control' && (
            <div className="grid grid-cols-12 gap-4 lg:gap-6 items-start">
              <div className="col-span-12 lg:col-span-8 min-w-0 max-w-4xl lg:max-w-none mx-auto w-full">
              <PumpControlPanel
                control={controlState}
                actualPumpActive={telemetry.actualPumpActive}
                pumpStoppedByDevice={pumpStoppedByDevice}
                cooldownInfo={cooldown}
                isOnline={telemetry.isOnline}
                serverProblem={serverProblem}
                onTriggerOfflineModal={() => {
                  if (serverProblem) alert(SERVER_PROBLEM_MESSAGE);
                  else setShowOfflineModal(true);
                }}
                readOnly={!canEdit}
                onRequestLogin={() => setShowLoginModal(true)}
                onUpdateControl={handleUpdateControl}
                onDirtyChange={setIsConfigDirty}
                saveRef={pumpControlSaveRef}
                discardRef={pumpControlDiscardRef}
              />
              </div>

              {/* Ringkasan kondisi di samping panel (desktop saja) */}
              <aside className="hidden lg:block lg:col-span-4 lg:sticky lg:top-24">
                <ControlSummary
                  hasData={telemetry.hasData}
                  ppm={telemetry.ppmStabil}
                  targetMin={Number(controlState.target_ppm_min ?? 560)}
                  targetMax={Number(controlState.target_ppm_max ?? 840)}
                  isManualMode={isManualMode}
                  isPumpActive={isPumpActive}
                  cooldown={cooldown}
                />
              </aside>
            </div>
          )}

          {/* TAB 3: DATABASE LOG & CALIBRATION */}
          {activeTab === 'history' && (
            <div className="grid grid-cols-12 gap-5 sm:gap-6 items-start font-mono">
              <div className="col-span-12 xl:col-span-4 xl:order-2 space-y-5 sm:space-y-6 xl:sticky xl:top-24">
              <div className="rounded-2xl border border-brand-800 bg-gradient-to-br from-brand-900 to-brand-950 p-4 sm:p-6 text-zinc-100 shadow-lg">
                <div className="flex flex-col sm:flex-row xl:flex-col xl:items-start sm:items-center justify-between gap-3 mb-4">
                  <div>
                    <h2 className="text-xs font-bold tracking-wider text-white flex items-center gap-2">
                      <Database className="h-4 w-4 shrink-0 text-accent-400" />
                      STATUS PENYIMPANAN DATABASE
                    </h2>
                    <p className="text-xs text-white/75 mt-0.5 font-semibold">
                      Pusat Rekam Riwayat Data Sensor Hidroponik (Cloud Database)
                    </p>
                  </div>
                  <button
                    onClick={handleInitDatabase}
                    disabled={isInitializingDb}
                    className="self-start sm:self-auto rounded-lg bg-accent-400 px-3 py-1.5 text-xs font-bold text-brand-950 hover:bg-accent-300 disabled:opacity-60 transition cursor-pointer shadow-xs"
                  >
                    {isInitializingDb ? 'MEMPROSES...' : 'PERIKSA TABEL'}
                  </button>
                </div>
                <p className="text-xs text-white/80 border-t border-white/10 pt-3 font-semibold">
                  Tabel Tersedia: <span className="text-accent-400 font-bold">sensor_logs (Riwayat)</span> &bull;{' '}
                  <span className="text-accent-400 font-bold">system_control (Aturan Kontrol)</span>.
                </p>
                {dbInitMessage && (
                  <p className="text-xs text-accent-300 mt-2 font-semibold">
                    {dbInitMessage}
                  </p>
                )}
              </div>
              </div>

              <div className="col-span-12 xl:col-span-8 xl:order-1 min-w-0 rounded-2xl border border-brand-800 bg-brand-950 p-4 sm:p-6 text-zinc-100 shadow-lg">
                <div className="mb-4">
                  <h2 className="text-xs font-bold tracking-wider text-white uppercase flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-accent-400" />
                    RIWAYAT REKAM DATA SENSOR &amp; POMPA
                  </h2>
                  <p className="text-xs text-white/75 mt-0.5 font-semibold">
                    Catatan riwayat kondisi nutrisi dan pompa (data terbaru di atas)
                  </p>
                  <p className="text-[10px] text-accent-300 sm:hidden block mt-1 font-sans">
                    💡 Geser ke samping untuk kolom lain &bull; Scroll atas/bawah untuk riwayat lengkap ({logs.length} data)
                  </p>
                </div>

                <div 
                  className="overflow-auto max-h-[30rem] lg:max-h-[calc(100vh-16rem)] rounded-xl border border-white/10 bg-[#00120b] overscroll-contain"
                  style={{ WebkitOverflowScrolling: 'touch' }}
                >
                  <table className="w-full min-w-[580px] text-left text-xs">
                    <thead className="sticky top-0 z-10 bg-brand-900 border-b border-white/10 text-accent-300 font-bold shadow-xs">
                      <tr>
                        <th className="p-3 whitespace-nowrap">NO</th>
                        <th className="p-3 whitespace-nowrap">WAKTU</th>
                        <th className="p-3 whitespace-nowrap">BACAAN SENSOR</th>
                        <th className="p-3 whitespace-nowrap">TEGANGAN</th>
                        <th className="p-3 whitespace-nowrap">PPM MENTAH</th>
                        <th className="p-3 whitespace-nowrap">PPM STABIL</th>
                        <th className="p-3 whitespace-nowrap">STATUS POMPA</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-900 text-zinc-100 font-bold">
                      {logs.length === 0 && (
                        <tr>
                          <td colSpan={7} className="p-6 text-center text-zinc-400">
                            Belum ada data dari alat.
                          </td>
                        </tr>
                      )}
                      {logs.map((log, index) => (
                        <tr key={`${log.packet_id}-${index}`} className="hover:bg-zinc-900/50 transition">
                          <td className="p-3 whitespace-nowrap text-white">{log.packet_id}</td>
                          <td className="p-3 whitespace-nowrap text-zinc-300">{log.timestamp}</td>
                          <td className="p-3 whitespace-nowrap">{log.adc_raw}</td>
                          <td className="p-3 whitespace-nowrap">{log.voltage}</td>
                          <td className="p-3 whitespace-nowrap">{log.ppm_raw.toFixed(1)}</td>
                          <td className="p-3 whitespace-nowrap text-emerald-400">{log.ppm_filtered.toFixed(1)}</td>
                          <td className="p-3 whitespace-nowrap">
                            <span className="inline-flex items-center gap-1.5">
                              <span
                                className={`inline-block h-2 w-2 rounded-full transition-colors duration-300 ${
                                  log.is_active ? 'bg-emerald-400' : 'bg-zinc-400'
                                }`}
                              />
                              {log.relay}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="col-span-12 xl:order-3">
                <CalibrationInfo />
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Navigasi utama HP (< 768px) */}
      <BottomNav activeTab={activeTab} onSelect={handleSelectTab} manualWarning={isManualMode} />
    </div>
  );
}