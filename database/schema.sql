-- ============================================================
-- SKEMA DATABASE VERCEL POSTGRES / NEON (PROJEK HIDROPONIK)
-- ============================================================
-- Harus sama dengan ensureSchemaUpdated() di src/lib/db/queries.ts.
-- Aplikasi juga bisa membuat skema ini sendiri lewat tombol "Inisialisasi Tabel DB"
-- (POST /api/init-db, khusus admin).

-- 1. Tabel Log Sensor (Data dikirim berkala oleh ESP32)
--    Log lebih tua dari 30 hari dihapus otomatis oleh aplikasi (SENSOR_LOG_RETENTION_DAYS).
CREATE TABLE IF NOT EXISTS sensor_logs (
    id BIGSERIAL PRIMARY KEY,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    adc_raw INTEGER NOT NULL,
    tegangan REAL NOT NULL,
    ppm_raw REAL NOT NULL,
    ppm_stabil REAL NOT NULL,
    status_pompa BOOLEAN NOT NULL DEFAULT false
);

-- Index waktu untuk kueri grafik & pembersihan log yang cepat
CREATE INDEX IF NOT EXISTS idx_sensor_logs_created_at ON sensor_logs(created_at DESC);

-- 2. Tabel Kontrol Sistem & Pompa (Diatur via Web Dashboard / ESP32)
CREATE TABLE IF NOT EXISTS system_control (
    id VARCHAR(32) PRIMARY KEY DEFAULT 'default',
    pump_mode VARCHAR(16) NOT NULL DEFAULT 'auto',   -- 'auto' (sensor) atau 'manual' (tombol web)
    pump_state BOOLEAN NOT NULL DEFAULT false,       -- Saklar web ON (true) / OFF (false)
    target_ppm_min REAL NOT NULL DEFAULT 560.0,
    target_ppm_max REAL NOT NULL DEFAULT 840.0,
    cooldown_minutes INTEGER NOT NULL DEFAULT 60,    -- Lama satu periode jeda (menit)
    cooldown_enabled BOOLEAN NOT NULL DEFAULT true,  -- Fitur jeda aktif?
    cooldown_max_cycles INTEGER NOT NULL DEFAULT 1,  -- Jatah dosing otomatis per periode
    cycle_count INTEGER NOT NULL DEFAULT 0,          -- Jatah yang sudah terpakai di periode ini
    window_started_at TIMESTAMP WITH TIME ZONE,      -- Awal periode jeda berjalan
    last_dosing_at TIMESTAMP WITH TIME ZONE,         -- Waktu dosing otomatis terakhir
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Database lama (dibuat sebelum fitur jeda): tambahkan kolom yang belum ada
ALTER TABLE system_control ADD COLUMN IF NOT EXISTS cooldown_minutes INTEGER NOT NULL DEFAULT 60;
ALTER TABLE system_control ADD COLUMN IF NOT EXISTS cooldown_enabled BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE system_control ADD COLUMN IF NOT EXISTS cooldown_max_cycles INTEGER NOT NULL DEFAULT 1;
ALTER TABLE system_control ADD COLUMN IF NOT EXISTS cycle_count INTEGER NOT NULL DEFAULT 0;
ALTER TABLE system_control ADD COLUMN IF NOT EXISTS window_started_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE system_control ADD COLUMN IF NOT EXISTS last_dosing_at TIMESTAMP WITH TIME ZONE;

-- Masukkan default row kontrol jika belum ada
INSERT INTO system_control (id, pump_mode, pump_state, target_ppm_min, target_ppm_max, cooldown_minutes, cooldown_enabled, cooldown_max_cycles, cycle_count)
VALUES ('default', 'auto', false, 560.0, 840.0, 60, true, 1, 0)
ON CONFLICT (id) DO NOTHING;
