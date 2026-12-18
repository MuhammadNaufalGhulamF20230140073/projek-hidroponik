// Test logika cooldown / jatah siklus pompa otomatis (audit #15).
// Jalankan: npm test   (memakai test runner bawaan Node, butuh Node 22.18+ untuk membaca .ts)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getCooldownSettings, getCooldownStatus, planCooldownOnReport } from '../src/lib/cooldown.ts';

const T0 = Date.UTC(2026, 11, 18, 8, 0, 0); // waktu awal tetap agar hasil test selalu sama
const min = (m) => m * 60 * 1000;
const iso = (ms) => new Date(ms).toISOString();

/** Pengaturan dasar: mode auto, jeda 60 menit, jatah 1 siklus, belum ada periode. */
const control = (overrides = {}) => ({
  pump_mode: 'auto',
  cooldown_enabled: true,
  cooldown_minutes: 60,
  cooldown_max_cycles: 1,
  cycle_count: 0,
  window_started_at: null,
  last_dosing_at: null,
  ...overrides,
});

const report = (overrides = {}) => ({ isPumpOn: false, dosingStarted: false, dosingCompleted: false, ...overrides });

test('pengaturan: nilai kosong / tidak wajar memakai batas aman', () => {
  assert.deepEqual(getCooldownSettings({}), { enabled: true, totalSeconds: 3600, maxCycles: 1 });
  assert.deepEqual(getCooldownSettings({ cooldown_minutes: 0, cooldown_max_cycles: 0 }), {
    enabled: true,
    totalSeconds: 3600,
    maxCycles: 1,
  });
  assert.equal(getCooldownSettings({ cooldown_enabled: false }).enabled, false);
});

test('dosing otomatis mulai: periode baru dimulai, belum dikunci', () => {
  const plan = planCooldownOnReport(control(), report({ isPumpOn: true, dosingStarted: true }), T0);
  assert.deepEqual(plan.updates, [{ window_started_at: iso(T0), last_dosing_at: iso(T0) }]);
  assert.equal(plan.inCooldown, false);
});

test('dosing otomatis selesai dan jatah habis: 1 siklus dihitung dan cooldown terkunci', () => {
  const c = control({ window_started_at: iso(T0) });
  const plan = planCooldownOnReport(c, report({ dosingCompleted: true }), T0 + min(3));
  assert.deepEqual(plan.updates, [{ cycle_count: 1, last_dosing_at: iso(T0 + min(3)) }]);
  assert.equal(plan.inCooldown, true);
  assert.equal(plan.remainingSeconds, 57 * 60);
});

test('dosing selesai tapi jatah masih ada: siklus dihitung, belum dikunci', () => {
  const c = control({ cooldown_max_cycles: 2, window_started_at: iso(T0) });
  const plan = planCooldownOnReport(c, report({ dosingCompleted: true }), T0 + min(3));
  assert.equal(plan.updates[0].cycle_count, 1);
  assert.equal(plan.inCooldown, false);
});

test('jatah habis & periode berjalan: terkunci saat pompa mati', () => {
  const c = control({ cycle_count: 1, window_started_at: iso(T0) });
  const plan = planCooldownOnReport(c, report({ isPumpOn: false }), T0 + min(30));
  assert.deepEqual(plan.updates, []);
  assert.equal(plan.inCooldown, true);
  assert.equal(plan.remainingSeconds, 30 * 60);
});

test('jatah habis tapi pompa masih memompa: tidak dikunci paksa', () => {
  const c = control({ cycle_count: 1, window_started_at: iso(T0) });
  const plan = planCooldownOnReport(c, report({ isPumpOn: true }), T0 + min(30));
  assert.equal(plan.inCooldown, false);
});

test('periode habis: jatah siklus kembali 0 dan tidak terkunci', () => {
  const c = control({ cycle_count: 1, window_started_at: iso(T0), last_dosing_at: iso(T0 + min(3)) });
  const plan = planCooldownOnReport(c, report(), T0 + min(61));
  assert.deepEqual(plan.updates, [{ cycle_count: 0, window_started_at: null }]);
  assert.equal(plan.inCooldown, false);
});

test('periode habis lalu dosing mulai: reset dulu, kemudian periode baru', () => {
  const c = control({ cycle_count: 1, window_started_at: iso(T0) });
  const now = T0 + min(61);
  const plan = planCooldownOnReport(c, report({ isPumpOn: true, dosingStarted: true }), now);
  assert.deepEqual(plan.updates, [
    { cycle_count: 0, window_started_at: null },
    { window_started_at: iso(now), last_dosing_at: iso(now) },
  ]);
  assert.equal(plan.inCooldown, false);
});

test('dosing mulai lagi saat periode masih berjalan: periode tidak diulang dari awal', () => {
  const c = control({ cooldown_max_cycles: 3, cycle_count: 1, window_started_at: iso(T0) });
  const plan = planCooldownOnReport(c, report({ isPumpOn: true, dosingStarted: true }), T0 + min(10));
  assert.deepEqual(plan.updates, []);
});

test('mode manual: tanda dosing tidak dihitung sebagai siklus (audit #8)', () => {
  const c = control({ pump_mode: 'manual' });
  const started = planCooldownOnReport(c, report({ isPumpOn: true, dosingStarted: true }), T0);
  const finished = planCooldownOnReport(c, report({ dosingCompleted: true }), T0 + min(2));
  assert.deepEqual(started.updates, []);
  assert.deepEqual(finished.updates, []);
  assert.equal(finished.inCooldown, false);
});

test('cooldown dimatikan: tidak ada hitungan dan tidak pernah terkunci', () => {
  const c = control({ cooldown_enabled: false, cycle_count: 5, window_started_at: iso(T0) });
  const plan = planCooldownOnReport(c, report({ dosingCompleted: true }), T0 + min(1));
  assert.deepEqual(plan, { updates: [], inCooldown: false, remainingSeconds: 0 });
});

test('data lama tanpa window_started_at: periode dihitung dari last_dosing_at', () => {
  const c = control({ cycle_count: 1, last_dosing_at: iso(T0) });
  const plan = planCooldownOnReport(c, report(), T0 + min(10));
  assert.equal(plan.inCooldown, true);
  assert.equal(plan.remainingSeconds, 50 * 60);
});

test('dosing selesai tanpa laporan mulai sebelumnya: periode baru dimulai dengan sisa waktu penuh (15a)', () => {
  const plan = planCooldownOnReport(control(), report({ dosingCompleted: true }), T0);
  assert.deepEqual(plan.updates, [{ cycle_count: 1, last_dosing_at: iso(T0), window_started_at: iso(T0) }]);
  assert.equal(plan.inCooldown, true);
  assert.equal(plan.remainingSeconds, 60 * 60); // dulu terbaca 0 detik
});

test('status dashboard: terkunci dengan sisa waktu', () => {
  const status = getCooldownStatus(control({ cycle_count: 1, window_started_at: iso(T0) }), T0 + min(30) + 3000);
  assert.equal(status.isInCooldown, true);
  assert.equal(status.remainingSeconds, 30 * 60 - 3);
  assert.equal(status.currentCycles, 1);
  assert.equal(status.windowExpired, false);
});

test('status dashboard: periode habis = jatah kembali 0', () => {
  const status = getCooldownStatus(control({ cycle_count: 1, window_started_at: iso(T0) }), T0 + min(60));
  assert.equal(status.isInCooldown, false);
  assert.equal(status.currentCycles, 0);
  assert.equal(status.windowExpired, true);
});

test('status dashboard: cooldown dimatikan tidak pernah terkunci', () => {
  const status = getCooldownStatus(
    control({ cooldown_enabled: false, cycle_count: 9, window_started_at: iso(T0) }),
    T0 + min(1)
  );
  assert.equal(status.enabled, false);
  assert.equal(status.isInCooldown, false);
});
